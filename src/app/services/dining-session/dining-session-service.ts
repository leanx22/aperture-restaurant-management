import { inject, Injectable } from "@angular/core";
import { SUPABASE_CLIENT } from "src/app/tokens/supabase/supabase.token";
import { NewSessionPayload, DiningSession } from "./SessionTypes";

@Injectable({
  providedIn: "root",
})
export class DiningSessionService {
  private supabase = inject(SUPABASE_CLIENT);

  /**
   * NO USAR DIRECTAMENTE. HACERLO MEDIANTE EL ORQUESTADOR!
   * Crea una nueva 'dining session'
   * @param newSessionPayload Data necesaria para la creación de una nueva sesión.
   * @returns Retorna success dependiendo del rsultado, y el ID de la nueva sesión creada.
   */
  async createSession(
    newSessionPayload: NewSessionPayload,
  ): Promise<{ success: boolean; sessionId: string | null }> {
    if (newSessionPayload.client_id == "") {
      newSessionPayload.client_id = null;
    }

    if (newSessionPayload.guest_id == "") {
      newSessionPayload.guest_id = null;
    }

    const sessionCreationResult = await this.supabase
      .from("dining_sessions")
      .insert([
        {
          table_id: newSessionPayload.table_id,
          client_id: newSessionPayload.client_id,
          guest_id: newSessionPayload.guest_id,
        },
      ])
      .select("id")
      .single();

    if (sessionCreationResult.error || !sessionCreationResult.data) {
      return { success: false, sessionId: null };
    }

    return { success: true, sessionId: sessionCreationResult.data.id };
  }

  /**
   * SOLO USAR MEDIANTE ORQUESTADOR.
   * Cambia el mozo de la sesión por el especificado por parámetro.
   * @param id ID de la sesión a actualizar.
   * @param waiterId Mozo a establecer.
   * @returns Objeto {success: true|false, data:null|dining_session}
   */
  async updateSessionWaiter(id: string, waiterId: string) {
    const queryResult = await this.supabase
      .from("dining_sessions")
      .update({ waiter_id: waiterId })
      .eq("id", id)
      .select()
      .single();

    if (queryResult.error) {
      console.error(
        "Error actualizando el mozo de la sesión:",
        queryResult.error,
      );
      return { success: false, data: null };
    }
    return { success: true, data: queryResult.data };
  }

  /**
   * Ojo con este método, elimina la sesión de una sin actualizar dependencias.
   * @param id ID de la sesión a eliminar.
   * @returns Success true o false según corresponda.
   */
  async hardDeleteSession(id: string): Promise<{ success: boolean }> {
    const sessionDeletionResult = await this.supabase
      .from("dining_sessions")
      .delete()
      .match({ id: id });

    if (sessionDeletionResult.error) {
      return { success: false };
    }
    return { success: true };
  }

  /**
   * NO USAR DIRECTAMENTE. UTILIZAR EL ORQUESTADOR!
   * Finaliza una sesión en curso.
   * Básicamente coloca el timeStamp en el campo deleted_at de la base de datos.
   * @param id ID de la sesión a terminar.
   * @returns Success true o false según corresponda.
   */
  async endSession(id: string): Promise<{ success: boolean }> {
    const currentTime = new Date().toISOString();

    const queryResult = await this.supabase
      .from("dining_sessions")
      .update({ ended_at: currentTime.toString() })
      .eq("id", id);

    if (queryResult.error) {
      return { success: false };
    }

    return { success: true };
  }

  /**
   * Obtiene toda la información de una sesión mediante su ID
   * @param id ID de la sesión
   * @returns Success TRUE o FALSE según corresponda y datos de la sesión.
   */
  async getSessionById(
    id: string,
  ): Promise<{ success: boolean; data: DiningSession | null }> {
    const queryResult = await this.supabase
      .from("dining_sessions")
      .select("*")
      .eq("id", id)
      .single();

    if (queryResult.error) {
      return {
        success: false,
        data: null,
      };
    }
    return {
      success: true,
      data: queryResult.data,
    };
  }

  /**
   * Busca una dining_session ACTIVA que corresponda al usuario otorgado.
   * @param userId Usuario del cual se quiere obtener su dining_session activa.
   * @returns Toda la información de la dining session.
   * @throws Error si ocurre un problema o si no existe una sesión activa.
   */
  async getClientActiveSession(userId: string): Promise<DiningSession|null> {
    const { data, error } = await this.supabase
      .from("dining_sessions")
      .select("*")
      .or(`client_id.eq.${userId},guest_id.eq.${userId}`)
      .is("ended_at", null)
      .maybeSingle();

    if (error) {
      throw new Error(
        "Ocurrió un error al obtener la sesión de comida activa del usuario.",
      );
    }

    if (!data) {
      return null;
    }

    return data as DiningSession;
  }

  /**
   * Sesión activa (sin ended_at) para el usuario logueado, sea cliente o invitado.
   */
  async getActiveSessionForUser(
    userId: string,
  ): Promise<{ success: boolean; data: DiningSession | null }> {
    const queryResult = await this.supabase
      .from("dining_sessions")
      .select("*")
      .or(`client_id.eq.${userId},guest_id.eq.${userId}`)
      .is("ended_at", null)
      .order("started_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (queryResult.error) {
      return { success: false, data: null };
    }
    return { success: true, data: queryResult.data };
  }


}
