import { Injectable, signal, inject } from '@angular/core';
import { RealtimeChannel } from '@supabase/supabase-js';
import { MessageDB } from 'src/app/shared/types/chat/messageTypes';
import { SUPABASE_CLIENT } from 'src/app/tokens/supabase/supabase.token';
import { ChatRequestDB } from 'src/app/shared/types/chat/chatRoomTypes';
import { ChatRequestService } from './client-chat-request-service';

@Injectable({
  providedIn: 'root',
})
export class RequestRealtimeService {
  private supabase = inject(SUPABASE_CLIENT);
  private requestService = inject(ChatRequestService);
  private channel?: RealtimeChannel;
  

  chatRequests = signal<ChatRequestDB[]>([]);

  /**
   * Actualiza la signal que tiene todos los requests.
   * @param request Nuevo request a añadir localmente.
   */
  private addRequest(request: ChatRequestDB) {
    this.chatRequests.update(current => {

    if (current.some(r => r.id === request.id)) {
      return current;
    }

    return [...current, request];
  });
}

  /**
   * Trae los request que ya hay en la base de datos.
   * Hace un SET a la signal.
   */
  public async loadPrevRequests(): Promise<void> {
    const requests = await this.requestService.getAllRequests();
    this.chatRequests.set(requests);
  }

  /**
   * Suscribe al usuario/mozo al realtime de las solicitudes.
   * Esto hace que la signal chatRequests comience a actualizarse.
   * @returns 
   */
  connect():void{
    if(this.channel)return;

    this.channel = this.supabase
    .channel('chat-requests-realtime')
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'chat_requests'
      },
      (payload)=>{
        if (payload.eventType === 'INSERT') {
          this.addRequest(payload.new as ChatRequestDB);
        }

        if (payload.eventType === 'UPDATE') {
          const updatedRequest = payload.new as ChatRequestDB;
          this.chatRequests.update(current => 
            current.map(req => req.id === updatedRequest.id ? updatedRequest : req)
          );
        }

        if (payload.eventType === 'DELETE') {
          const deletedRequest = payload.old as { id: string };
          this.chatRequests.update(current => 
            current.filter(req => req.id !== deletedRequest.id)
          );
        }
      }
    ).subscribe();
  }

  /**
   * Elimina el canal de mensajes por completo.
   */
  async disconnect():Promise<void>{
    if(!this.channel) return;
    await this.supabase.removeChannel(this.channel);
    this.channel = undefined;
  }

}
