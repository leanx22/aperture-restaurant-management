import { inject, Injectable } from "@angular/core";
import {ChatRequestDB, ChatRequestCreationPayload} from "src/app/shared/types/chat/chatRoomTypes";
import { SUPABASE_CLIENT } from "src/app/tokens/supabase/supabase.token";

@Injectable({
  providedIn: "root",
})
export class ChatRequestService {
  private readonly supabase = inject(SUPABASE_CLIENT);
  private readonly requestTable = "chat_requests";

  /**
   * Crea una nueva solicitud de chat.
   * @param payload Datos necesarios para la creación.
   * @returns La solicitud creada en la base de datos.
   * @throws Error de supabase en caso de no poder hacer el INSERT o si no se pudo
   * obtener la nueva solicitud creada desde la base de datos para el retorno.
   */
  public async createRequest(payload: ChatRequestCreationPayload): Promise<ChatRequestDB> {
    const { data, error } = await this.supabase
      .from(this.requestTable)
      .insert({
        dining_session_id: payload.dining_session_id,
        main_message: payload.main_message
      })
      .select()
      .single();

    if (error) {
      console.error('Supabase ChatRequest INSERT error:', error);
      throw new Error(`Hubo un error al intentar crear la solicitud: ${error.message}`);
    }

    if (!data) {
      throw new Error('Creación exitosa, no se pudo obtener la fila insertada.');
    }

    return data;
  }

  /**
   * Obtiene todas las solicitudes que aún no están atendidas.
   * @returns Solicitudes sin atender. (Sin mozo asignado)
   * @throws Error en la consulta de supabase.
   */
  public async getPendingRequests(): Promise<ChatRequestDB[]> {
    const {data, error} = await this.supabase
    .from(this.requestTable)
    .select()
    .is('accepted_by_waiter_id', null);

    if (error) {
      throw new Error("No se pudo obtener las solicitudes de chat pendientes.");
    }

    return (data as ChatRequestDB[]) || [];
  }

  /**
   * Relaciona un mozo a la request.
   * Su uso principal es para que el mozo acepte la solicitud.
   * @param requestId ID de la solicitud.
   * @param waiterId Mozo que aceptó responder la solicitud.
   * @param updateStaus Indica si se debe actualizar el estado de la solicitud a 'active' automáticamente.
   * Por defecto es VERDADERO.
   * @returns La informacion de la solicitud actualizada.
   * @throws Error al obtener las solicitud desde supabase.
   */
  public async assignWaiterToRequest(requestId: string, waiterId: string, updateStaus: boolean = true): Promise<ChatRequestDB> {
    const { data, error } = await this.supabase
      .from(this.requestTable)
      .update({ accepted_by_waiter_id: waiterId })
      .eq("id", requestId)
      .is("accepted_by_waiter_id", null)
      .select()
      .single();

    if (error || !data) {
      console.error("Error de supabase al querer asignar mozo a la solicitud: ", error);
      throw new Error("No se pudo aceptar la solicitud.");
    }
    
    if(updateStaus) this.updateRequestStatus(requestId, 'active');

    return data;
  }

  /**
   * Actualiza el estado de la solicitud.
   * NO realiza validaciones, se confía que el cambio tenga sentido.
   * @param requestId Request a actualizar.
   * @param status Nuevo estado.
   * @throws Error de supabase.
   */
  public async updateRequestStatus(requestId: string, status: 'pending' | 'active' | 'closed'){
    const { data, error } = await this.supabase
      .from(this.requestTable)
      .update({ status: status })
      .eq("id", requestId)

    if(error){
      console.error("Error de actualización de estado de request: ",error);
      throw new Error("No se pudo actualizar el estado de la solicitud.");
    }
  }

  /**
   * Obtiene todas las solicitudes de chat de la sesión indicada.
   * @param dining_session_id Sesión a averiguar.
   * @param onlyPending Indica si sólo se quiere obtener las solicitudes pendientes (sin mozo asignado)
   * @returns Listado de solicitudes.
   * @throws Error de supabase.
   */
  public async getSessionRequests(dining_session_id: string, onlyPending: boolean = true){
    let results;    
    
    if(!onlyPending){
      results = await this.supabase
      .from(this.requestTable)
      .select()
      .eq('dining_session_id', dining_session_id)
    }else{
      results = await this.supabase
      .from(this.requestTable)
      .select()
      .eq('dining_session_id', dining_session_id)
      .is('accepted_by_waiter_id', null)
    }


    if(results.error){
      console.error("Error de supabase al querer obtener las solicitudes de chat: ",results.error)
      throw new Error("No se pudo obtener las solicitudes de chat pendientes.");
    }

    return (results.data as ChatRequestDB[]) || [];
  }

  public async getAllRequests(){
    const {data, error} = await this.supabase
    .from(this.requestTable)
    .select();

    if(error){
      console.error("Error de supabase al querer obtener todas las solicitudes de chat: ",error)
      throw new Error("No se pudo obtener todas las solicitudes de chat.");
    }

    return (data as ChatRequestDB[]) || [];
  }

}
