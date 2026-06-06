import { Injectable, signal, inject } from '@angular/core';
import { RealtimeChannel } from '@supabase/supabase-js';
import { Message } from 'src/app/shared/types/chat/messageTypes';
import { SUPABASE_CLIENT } from 'src/app/tokens/supabase/supabase.token';
import { ChatRoom } from 'src/app/shared/types/chat/chatRoomTypes';
import { ChatRoomService } from '../database/chatroom-service';

@Injectable({
  providedIn: 'root',
})
export class RequestRealtimeService {
  private readonly SUPA = inject(SUPABASE_CLIENT);
  private readonly CRMSERVICE = inject(ChatRoomService);
  private channel?: RealtimeChannel;
  
  private chatRooms = signal<ChatRoom[]>([]);
  public chatRoomList = this.chatRooms.asReadonly();


  /**
   * Actualiza la signal contenedora de chat rooms. Evita duplicados.
   * @param request Nuevo chat room a añadir localmente.
   */
  private addChatRoom(chatRoom: ChatRoom) {
    this.chatRooms.update(current => {

    if (current.some(cr => cr.id === chatRoom.id)) {
      return current;
    }

    return [...current, chatRoom];
  });
  }

  /**
   * Guarda los chatrooms guardados en la base de datos en la signal correspondiente.
   */
  public async loadChatRooms(): Promise<void> {
    const chatrooms = await this.CRMSERVICE.getChatRooms();
    this.chatRooms.set(chatrooms);
  }

  /**
   * Suscribe al realtime de las chat rooms.
   * Crea un nuevo canal si no existe previamente, recordar utilizar disconnect()!
   * Además comienza a actualizar la signal contenedora de chat rooms automáticamente.
   */
  connect():void{
    if(this.channel)return;

    this.channel = this.SUPA
    .channel('chatrooms-realtime-channel')
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'chat',
        table: 'chat_rooms'
      },
      (payload)=>{
        if (payload.eventType === 'INSERT') {
          this.addChatRoom(payload.new as ChatRoom);
        }

        if (payload.eventType === 'UPDATE') {
          const updatedCR = payload.new as ChatRoom;
          this.chatRooms.update(current => 
            current.map(cr => cr.id === updatedCR.id ? updatedCR : cr)
          );
        }

        if (payload.eventType === 'DELETE') {
          const deletedCR = payload.old as { id: string };
          this.chatRooms.update(current => 
            current.filter(cr => cr.id !== deletedCR.id)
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
    await this.SUPA.removeChannel(this.channel);
    this.channel = undefined;
  }

}
