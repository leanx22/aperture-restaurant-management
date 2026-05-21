import { inject, Injectable } from "@angular/core";
import {
  ChatRequest,
  PendingRequestRow,
} from "src/app/shared/types/chat/chatRequest";
import { SUPABASE_CLIENT } from "src/app/tokens/supabase/supabase.token";

@Injectable({
  providedIn: "root",
})
export class ClientChatRequestService {
  private readonly supabase = inject(SUPABASE_CLIENT);
  private readonly table = "client_chat_requests";

  /**
   * Crea una nueva solicitud de chat.
   * @param dining_session_id Sesión de comida la cual solicita el chat.
   * @returns La información de la nueva request generada. THROW en caso de error.
   */
  public async createRequest(
    dining_session_id: string,
    content: string,
  ): Promise<ChatRequest> {
    const { data, error } = await this.supabase
      .from(this.table)
      .insert({
        dining_session_id: dining_session_id,
        main_content: content,
      })
      .select()
      .single();

    if (error) {
      console.error('Supabase INSERT error:', error);
      throw new Error(`Failed to create request: ${error.message}`);
    }

    if (!data) {
      throw new Error('Insert executed, but no data was returned.');
    }

    return data;
  }

  /**
   * Obtiene todas las solicitudes que aún no están atendidas.
   * De yapa te trae el nombre del cliente y el path de su foto.
   * @returns Solicitudes sin atender. (Sin mozo asignado)
   */
  public async getPendingRequests(): Promise<PendingRequestRow[]> {
    const { data, error } = await this.supabase.rpc(
      "get_pending_client_chat_requests",
    );

    if (error) {
      throw new Error("No se pudo obtener las solicitudes de chat pendientes.");
    }

    return (data as PendingRequestRow[]) || [];
  }

  public async getActiveSessionRequests(dining_session_id: string): Promise<ChatRequest[]>{
    const { data, error } = await this.supabase
      .from(this.table)
      .select()
      .eq("dining_session_id", dining_session_id)
      .not("accepted_by_waiter_id", 'is',null);

    if(error) throw new Error("No se pudo obtener las solicitudes activas.");
    return data || [];
  }

  /**
   * Relaciona un mozo a la request, indicando que es él quien la aceptó.
   * @param requestId ID de la solicitud.
   * @param waiterId Mozo que aceptó responder la solicitud.
   * @returns La informacion de la solicitud actualizada. THROW en caso de error.
   */
  public async acceptRequest(
    requestId: string,
    waiterId: string,
  ): Promise<ChatRequest> {
    const { data, error } = await this.supabase
      .from(this.table)
      .update({ accepted_by_waiter_id: waiterId })
      .eq("id", requestId)
      .is("accepted_by_waiter_id", null)
      .select()
      .single();

    if (error || !data) {
      throw new Error("No se pudo aceptar la solicitud.");
    }
    return data;
  }

public async isSessionWaitingAcceptance(
  dining_session_id: string,
): Promise<boolean> {
  const { data, error } = await this.supabase
    .from(this.table)
    .select('id')
    .eq('dining_session_id', dining_session_id)
    .is('accepted_by_waiter_id', null)
    .limit(1)
    .maybeSingle();

  if (error) {
    console.error('Fallo de supabase: ',error);
    // throw new Error(
    //   'No se pudo consultar si la sesión está esperando que acepten su solicitud.'
    // );
    throw new Error(`Database error checking session status: ${error.message}`);
  }

  return data !== null;
}

  //public async closeRequest(requestId: string) {}
}
