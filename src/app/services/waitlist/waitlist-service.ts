import { inject, Injectable } from "@angular/core";
import { SUPABASE_CLIENT } from "src/app/tokens/supabase/supabase.token";
import { NewWaitlistEntryPayload, WaitlistEntry } from "./WaitlistTypes";
import { SessionOrquestator } from "../session-orquestator/session-orquestator";

@Injectable({
  providedIn: "root",
})
export class WaitlistService {
  private supabase = inject(SUPABASE_CLIENT);
  private tableName = "waitlist_entries";
  private orquestator = inject(SessionOrquestator);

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
   * Estrategia (Opción B):
   *   1. UPDATE condicional sobre tables: solo cambia a 'waiting' si seguía en 'available'.
   *      El UPDATE conditional es atómico a nivel row, por lo que si dos metres intentan
   *      asignar la misma mesa al mismo tiempo, exactamente uno gana.
   *   2. UPDATE de la entrada de la lista: pasa a 'assigned' y guarda mesa + timestamp.
   *   3. INSERT en dining_sessions con la información del sujeto. waiter_id se deja
   *      en null y se llena cuando el mozo tome la mesa, igual que en session-orquestator.
   * Si una etapa posterior falla, intenta rollback best-effort para no dejar la mesa
   * marcada con sesión iniciada sin sesión asociada.
   */
  async assignTable(
    entryId: string,
    tableId: number,
  ): Promise<{
    success: boolean;
    data: { sessionId: string } | null;
    message: string | null;
  }> {
    // 'waiting' alinea con la convencion de session-orquestator: mesa con sesion iniciada,
    // esperando atencion del mozo. No es 'occupied' para no generar dos convenciones paralelas.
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

    const closeEntry = await this.supabase
      .from(this.tableName)
      .update({
        status: "assigned",
        assigned_table_id: tableId,
        assigned_at: new Date().toISOString(),
      })
      .eq("id", entryId)
      .eq("status", "waiting")
      .select("client_id, guest_id")
      .maybeSingle();

    if (closeEntry.error || !closeEntry.data) {
      await this.releaseTable(tableId);
      return {
        success: false,
        data: null,
        message: "La entrada ya no está en espera.",
      };
    }

    try {
      const sessionId = await this.orquestator.startNewSession({
        table_id: tableId,
        client_id: closeEntry.data.client_id,
        guest_id: closeEntry.data.guest_id,
      });

      return {
        success: true,
        data: { sessionId },
        message: null,
      };
    } catch (error: any) {
      await this.releaseTable(tableId);
      await this.reopenEntry(entryId);
      return {
        success: false,
        data: null,
        message: error.message ?? "No se pudo crear la sesión.",
      };
    }
  }

  private async releaseTable(tableId: number) {
    await this.supabase
      .from("tables")
      .update({ table_state_type: "available" })
      .eq("id", tableId);
  }

  private async reopenEntry(entryId: string) {
    await this.supabase
      .from(this.tableName)
      .update({
        status: "waiting",
        assigned_table_id: null,
        assigned_at: null,
      })
      .eq("id", entryId);
  }
}
