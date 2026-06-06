import { inject, Injectable } from "@angular/core";
import { SUPABASE_CLIENT } from "src/app/tokens/supabase/supabase.token";
import { NewWaitlistEntryPayload, WaitlistEntry } from "./WaitlistTypes";
import { SessionOrquestator } from "../session-orquestator/session-orquestator";
import { DiningSessionService } from "../dining-session/dining-session-service";

@Injectable({
  providedIn: "root",
})
export class WaitlistService {
  private supabase = inject(SUPABASE_CLIENT);
  private tableName = "waitlist_entries";
  private orquestator = inject(SessionOrquestator);
  private diningSessionService = inject(DiningSessionService);

  /**
   * Suma un cliente registrado o un invitado a la lista de espera del local.
   * El payload tiene que traer exactamente uno de client_id o guest_id en null y el otro
   * con el id correspondiente; la base lo valida con un CHECK XOR.
   */
  async addToWaitlist(payload: NewWaitlistEntryPayload): Promise<{
    success: boolean;
    data: WaitlistEntry | null;
    message: string | null;
  }> {
    const { data, error } = await this.supabase
      .from(this.tableName)
      .insert([
        {
          client_id: payload.client_id,
          guest_id: payload.guest_id,
          display_name: payload.display_name,
          photo_path: payload.photo_path,
          party_size: payload.party_size,
        },
      ])
      .select("*")
      .single();

    if (error || !data) {
      // 23505 = unique violation; lo dispara el indice parcial cuando ya existe una entrada activa.
      if ((error as { code?: string } | null)?.code === "23505") {
        return {
          success: false,
          data: null,
          message: "Ya estás en la lista de espera.",
        };
      }
      return {
        success: false,
        data: null,
        message: error?.message ?? "No se pudo sumar a la lista de espera.",
      };
    }
    return { success: true, data, message: null };
  }

  /**
   * Devuelve las entradas activas (status = waiting) ordenadas por orden de llegada.
   * Pensado para la pantalla del metre.
   */
  async getActiveWaitlist(): Promise<{
    success: boolean;
    data: WaitlistEntry[] | null;
  }> {
    const { data, error } = await this.supabase
      .from(this.tableName)
      .select("*")
      .eq("status", "waiting")
      .order("created_at", { ascending: true });

    if (error || !data) {
      return { success: false, data: null };
    }
    return { success: true, data };
  }

  /**
   * Trae la entrada activa (waiting o assigned) del sujeto recibido. Pasar el clientId
   * para clientes registrados o el guestId para invitados; nunca los dos a la vez.
   * Devuelve null si el sujeto no tiene entrada activa.
   */
  async getMyActiveEntry(params: {
    clientId?: string | null;
    guestId?: string | null;
  }): Promise<{ success: boolean; data: WaitlistEntry | null }> {
    let query = this.supabase
      .from(this.tableName)
      .select("*")
      .in("status", ["waiting", "assigned"])
      .order("created_at", { ascending: false })
      .limit(1);

    if (params.clientId) {
      query = query.eq("client_id", params.clientId);
    } else if (params.guestId) {
      query = query.eq("guest_id", params.guestId);
    } else {
      return { success: false, data: null };
    }

    const { data, error } = await query.maybeSingle();
    if (error) return { success: false, data: null };
    return { success: true, data: data ?? null };
  }

  /**
   * Cancela una entrada propia. La policy RLS solo permite pasar de waiting a cancelled
   * a quien sea sujeto de la entrada, así que el filtro adicional eq('status','waiting')
   * deja afuera el caso de doble cancelación.
   */
  async cancelOwnEntry(entryId: string): Promise<{ success: boolean }> {
    const { error } = await this.supabase
      .from(this.tableName)
      .update({ status: "cancelled" })
      .eq("id", entryId)
      .eq("status", "waiting");

    if (error) {
      return { success: false };
    }
    return { success: true };
  }

  /**
   * Asigna una mesa disponible a una entrada de la lista de espera.
   * Orden de operaciones (importante para evitar pushes prematuras):
   *   1. UPDATE condicional sobre tables: solo cambia a 'waiting' si seguía en 'available'.
   *      Atómico a nivel row, garantiza que dos metres no asignen la misma mesa.
   *   2. SELECT (sin escritura) de client_id/guest_id de la entrada. No dispara
   *      ningún trigger, sólo lee el sujeto que va a sentarse.
   *   3. INSERT en dining_sessions vía orquestator. Si esto falla, no llegamos
   *      al UPDATE de la entrada y por lo tanto el trigger notify_waitlist_assigned
   *      no se dispara: el cliente NO recibe una push falsa de "tu mesa está lista".
   *   4. UPDATE condicional de la entrada a 'assigned'. Recién acá se dispara la
   *      push, cuando la sesión ya existe.
   *
   * Cualquier falla en pasos 2-4 hace rollback best-effort de lo creado hasta el
   * momento (release mesa, hard-delete sesión).
   */
  async assignTable(
    entryId: string,
    tableId: number,
  ): Promise<{
    success: boolean;
    data: { sessionId: string } | null;
    message: string | null;
  }> {
    // Paso 1: claim atómico de la mesa.
    const claim = await this.supabase
      .from("tables")
      .update({ table_state_type: "waiting" })
      .eq("id", tableId)
      .eq("table_state_type", "available")
      .select("id")
      .maybeSingle();

    if (claim.error) {
      return { success: false, data: null, message: claim.error.message };
    }
    if (!claim.data) {
      return {
        success: false,
        data: null,
        message: "La mesa ya no está disponible.",
      };
    }

    // Paso 2: lookup de la entrada sin escribir (no dispara push).
    const entryLookup = await this.supabase
      .from(this.tableName)
      .select("client_id, guest_id")
      .eq("id", entryId)
      .eq("status", "waiting")
      .maybeSingle();

    if (entryLookup.error || !entryLookup.data) {
      await this.releaseTable(tableId);
      return {
        success: false,
        data: null,
        message: "La entrada ya no está en espera.",
      };
    }

    // Paso 3: crear la sesión. Si falla, rollback de la mesa y salimos sin push.
    let sessionId: string;
    try {
      sessionId = await this.orquestator.startNewSession({
        table_id: tableId,
        client_id: entryLookup.data.client_id,
        guest_id: entryLookup.data.guest_id,
      });
    } catch (error: any) {
      await this.releaseTable(tableId);
      return {
        success: false,
        data: null,
        message: error.message ?? "No se pudo crear la sesión.",
      };
    }

    // Paso 4: finalizar la entrada como assigned. El UPDATE condicional protege
    // contra una cancelación del cliente entre el lookup y este punto. La push
    // notify_waitlist_assigned se dispara recién acá, con la sesión ya creada.
    const closeEntry = await this.supabase
      .from(this.tableName)
      .update({
        status: "assigned",
        assigned_table_id: tableId,
        assigned_at: new Date().toISOString(),
      })
      .eq("id", entryId)
      .eq("status", "waiting")
      .select("id")
      .maybeSingle();

    if (closeEntry.error || !closeEntry.data) {
      // La entrada fue cancelada entre el lookup y ahora. Tiramos la sesión
      // recién creada y liberamos la mesa para no dejar estado huérfano.
      const cleanup = await this.diningSessionService.hardDeleteSession(sessionId);
      if (!cleanup.success) {
        console.error("[WaitlistService.assignTable] No se pudo limpiar la sesión huérfana", { sessionId });
      }
      await this.releaseTable(tableId);
      return {
        success: false,
        data: null,
        message: "La entrada ya no está en espera.",
      };
    }

    return {
      success: true,
      data: { sessionId },
      message: null,
    };
  }

  private async releaseTable(tableId: number) {
    await this.supabase
      .from("tables")
      .update({ table_state_type: "available" })
      .eq("id", tableId);
  }
}
