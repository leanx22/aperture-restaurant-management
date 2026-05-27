import { inject, Injectable, signal } from "@angular/core";
import { ChatRequestService } from "./client-chat-request-service";
import { MessageService } from "./message-service";
import { SupaStorageService } from "../supabase/storage/supa-storage-service";
import { ChatRequestDB, ChatRequestCreationPayload, ChatRequestCardView } from "src/app/shared/types/chat/chatRoomTypes";
import { DiningSessionService } from "../dining-session/dining-session-service";
import { SUPABASE_CLIENT } from "src/app/tokens/supabase/supabase.token";
import { MessageCreatePayload, MessageDB } from "src/app/shared/types/chat/messageTypes";

@Injectable({
  providedIn: "root",
})
export class ChatFacade {
  private readonly chatRequestService = inject(ChatRequestService);
  private readonly messagesService = inject(MessageService);
  
  private readonly diningService = inject(DiningSessionService);
  
  private readonly storageService = inject(SupaStorageService);
  private readonly supabase = inject(SUPABASE_CLIENT);

  /**
   * Crea una nueva request de chat para la sesión de comida.
   * @param dining_session_id Sesión de comida desde la que se pidió chatear con el mozo.
   * @param content Mensaje/consulta inicial del cliente.
   * @returns La información del request creado.
   * @throws Error con contenido en message. En caso de error al hacer insert en supabase.
   */
  public async createChatRequest(payload: ChatRequestCreationPayload) {
    const newRequest = await this.chatRequestService.createRequest(payload);
    return newRequest;
  }

  /**
   * Obtiene todas las request de chat que aún no han sido atendidas.
   * @returns Listado de las request pendientes.
   * @throws Error en caso de que no se encuentre la imagen del cliente, o en caso de error
   * por parte de supabase al realizar las consultas.
   */
  public async getAllPendingChatRequests(): Promise<ChatRequestDB[]> {
    const data = await this.chatRequestService.getPendingRequests();
    return data;
  }

  /**
   * Parsea una request para que sea consumible en el front, solo
   * con la informacion necesaria.
   * @param request Request a parsear.
   * @returns Request parseada a ChatRequestCardView para ser utilizada en el front.
   * @throws ni idea, re cansado ya.
   */
  public async parseRequestToView(request: ChatRequestDB): Promise<ChatRequestCardView> {
    const dining_session = await this.diningService.getSessionById(request.dining_session_id);
    if(!dining_session.success || !dining_session.data) throw new Error("No se pudo obtener la sesión de comida al parsear.");
    
    const table_number = dining_session.data.table_id;
    const client_id = dining_session.data.client_id;
    const guest_id = dining_session.data.guest_id;
    
    let display_name = "";
    let image = "";

    if(client_id){
      const {data, error} = await this.supabase
      .from('users')
      .select()
      .eq('id', client_id)
      .single();

      if(error){
        console.error("Error de supa al consultar los datos del cliente.");
      }

      if(!data){
        display_name = "Cliente"
      }else{
        display_name = data.display_name;
      }

      image = (await this.storageService.getUrlFromPath("profile-photos", data.photo)).data.publicUrl;

    }else if(guest_id){
      const {data, error} = await this.supabase
      .from('guests')
      .select()
      .eq('user_id', guest_id)
      .single();

      if(error){
        console.error("Error de supa al consultar los datos del invitado.");
      }

      if(!data){
        display_name = "Cliente invitado"
      }else{
        display_name = data.display_name;
      }

      image = (await this.storageService.getUrlFromPath("guest-profiles", data.photo)).data.publicUrl;
    }

    const chatRequestParsed:ChatRequestCardView = {
      id: request.id,
      status: request.status,
      sender_display_name: display_name,
      sender_photo_url: image,
      table_number: table_number,
      created_at: request.created_at,
      main_message: request.main_message
    }

    return chatRequestParsed;
    
    /*
    return await Promise.all(
      data.map(async (entry) => {
        if (!entry.customer_photo) {
          throw new Error("No se encontró photo para esta request.");
        }

        let image = await this.storageService.getUrlFromPath(
          "guest-profiles",
          entry.customer_name,
        );

        if (!image) {
          image = await this.storageService.getUrlFromPath(
            "profile-photos",
            entry.customer_photo,
          );
        }

        if (!image?.data?.publicUrl) {
          throw new Error("No se pudo obtener una imagen.");
        }

        return {
          request:entry,
          image_url: image.data.publicUrl,
        };
      }),
    );
    */
  }

  /**
   * Acepta la solicitud de chat y se le asigna a un mozo.
   * @param requestId ID de la request de chat.
   * @param waiterId ID del mozo al que se le va a asignar el chat.
   * @throws Error en caso de no poder aceptar la request por supabase.
   */
  public async acceptRequest(requestId: string, waiterId: string): Promise<ChatRequestDB> {
    const request = await this.chatRequestService.assignWaiterToRequest(requestId, waiterId);
    return request;
  }

  /**
   * Consulta si una sesión envió una consulta y aún no fue respondida.
   * @param dining_session Sesión de la que se quiere consultar.
   * @returns Boolean indicando si se está esperando o no.
   * @throws Error por parte de supabase.
   */
  public async hasAPendingRequest(dining_session: string): Promise<boolean> {    
    const requests = await this.chatRequestService.getSessionRequests(dining_session);
    const pendingRequests = requests.filter(req => req.status === 'pending');
    return pendingRequests.length > 0;
  }

  /**
   * Consulta si una sesión envió una consulta y aún está ACTIVA (atendida).
   * @param dining_session Sesión de la que se quiere consultar.
   * @returns Boolean indicando si ya hay un chat activo.
   * @throws Error por parte de supabase.
   */
  public async hasActiveRequest(dining_session: string): Promise<boolean>{
    const requests = await this.chatRequestService.getSessionRequests(dining_session);
    const activeRequests = requests.filter(req => req.status === 'active');
    return activeRequests.length > 0;
  }

  public async sendMessage(payload: MessageCreatePayload): Promise<MessageDB>{
    const message = await this.messagesService.sendMessage(payload);
    return message;
  }
}
