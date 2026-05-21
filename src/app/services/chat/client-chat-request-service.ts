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
  private readonly table = "client_chat_request";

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
      throw new Error("No se pudo crear la solicitud de consulta.");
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

    const request = data as PendingRequestRow[];

    if (error)
      throw new Error("No se pudo obtener las solicitudes de chat pendientes.");

    return data;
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

    if (error) {
      throw new Error("No se pudo aceptar la solicitud.");
    }
    return data;
  }

  //public async closeRequest(requestId: string) {}
}
