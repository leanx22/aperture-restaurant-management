import { inject, Injectable, signal } from "@angular/core";
import { ClientChatRequestService } from "./client-chat-request-service";
import { ConversationService } from "./conversation-service";
import { MessageService } from "./message-service";
import { SupaStorageService } from "../supabase/storage/supa-storage-service";
import { PendingRequestsProcessed } from "src/app/shared/types/chat/chatRequest";

@Injectable({
  providedIn: "root",
})
export class ChatFacade {
  private readonly chatRequestService = inject(ClientChatRequestService);
  private readonly conversationService = inject(ConversationService);
  private readonly messagesService = inject(MessageService);

  private readonly storageService = inject(SupaStorageService);

  // isWaitingAcceptance = signal<boolean>(false);
  // isOnConversation = signal<boolean>(false);

  public async createChatRequest(dining_session_id: string, content: string) {
    const newRequest = await this.chatRequestService.createRequest(
      dining_session_id,
      content,
    );
    return newRequest;
  }

  public async getPendingChatRequests(): Promise<PendingRequestsProcessed[]> {
    const data = await this.chatRequestService.getPendingRequests();

    return await Promise.all(
      data.map(async (entry) => {
        if (!entry.photo) {
          throw new Error("No se encontró photo para esta request.");
        }

        let image = await this.storageService.getUrlFromPath(
          "guest-profiles",
          entry.photo,
        );

        if (!image) {
          image = await this.storageService.getUrlFromPath(
            "profile-photos",
            entry.photo,
          );
        }

        if (!image?.data?.publicUrl) {
          throw new Error("No se pudo obtener una imagen.");
        }

        return {
          ...entry,
          image: image.data.publicUrl,
        };
      }),
    );
  }

  public async acceptRequest(requestId: string, waiterId: string) {
    const request = await this.chatRequestService.acceptRequest(
      requestId,
      waiterId,
    );

    const newConversation = await this.conversationService.createConversation(
      request.id,
    );

    await this.messagesService.sendMessage({
      conversation_id: newConversation.id,
      content: request.main_content,
      sender_type: "client", //Para que el primer mensaje aparezca como enviado por el cliente.
      sender_id: waiterId, //Deberia ser id del usuario
    });
  }

  public async isWaitingRequestAcceptance(dining_session: string): Promise<boolean> {    
    return await this.chatRequestService.isSessionWaitingAcceptance(dining_session);
  }

  public async hasActiveConversation(chat_request_id: string): Promise<boolean> {
    const conversations = await this.conversationService.getActiveConversationByRequest(chat_request_id);
    return conversations.length > 0
  }

  public async getRequestFromSession(dining_session_id: string){
    return await this.chatRequestService.getActiveSessionRequests(dining_session_id);
  }

}
