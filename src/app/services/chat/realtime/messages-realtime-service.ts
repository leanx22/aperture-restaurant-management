import { Injectable, signal, inject } from '@angular/core';
import { RealtimeChannel } from '@supabase/supabase-js';
import { Message } from 'src/app/shared/types/chat/messageTypes';
import { SUPABASE_CLIENT } from 'src/app/tokens/supabase/supabase.token';
import { MessageService } from '../database/message-service';

@Injectable({
  providedIn: 'root',
})
export class ChatRealtimeService {
  private readonly SUPA = inject(SUPABASE_CLIENT);
  private readonly MSJSERVICE = inject(MessageService);
  private channel?: RealtimeChannel;
  
  //private chatMessages = signal<Record<string, Message[]>>({}); //Pasar como computed en el compo
  private chatMessages = signal<Message[]>([]);
  public chatMessageList = this.chatMessages.asReadonly();


  /**
   * Agrega un mensaje nuevo de forma local a la signal contenedora.
   * @param message Nuevo mensaje a añadir.
   */
  private addMessage(message: Message){
    this.chatMessages.update(current => {
      if(current.some((m)=>m.id === message.id)){
        return current;
      }
      
      return[
        ...current, message
      ]
    });
  }

  /**
   * Carga los mensajes anteriores de las ultimas 6 horas y de las salas especificadas.
   * @param roomIds Salas de las que se quiere traer los mensajes.
   */
  public async loadMessages(roomIds: string[]): Promise<void> {
    if(!roomIds.length){
      this.chatMessages.set([]);
      return;
    }

    const sixHoursAgo = new Date(
      Date.now() - 6 * 60 * 60 * 1000
    ).toISOString();
    
    const messages = await this.MSJSERVICE
    .getMessages({
      room_ids:roomIds,
      created_at_gte:sixHoursAgo
    },{
      column:'created_at',
      ascending:true
    });
    this.chatMessages.set(messages);
  }

  /**
   * Suscribe al usuario al realtime de los mensajes, sólo de las salas especificadas.
   * Esto hace que la signal chatMessages comience a actualizarse.
   * @param roomIds Salas de chat a supervisar.
   * @returns 
   */
  connect(roomIds: string[]){
    if(this.channel)return;

    this.channel = this.SUPA
    .channel('messages-realtime-channel')
    .on(
      'postgres_changes',
      {
        event: 'INSERT',
        schema: 'public',
        table: 'chat_messages'
      },
      (payload)=>{
        const message = payload.new as Message;
        if(roomIds.includes(message.room_id)){
          this.addMessage(payload.new as Message);       
        }
      }
    ).subscribe();
  }

  /**
   * Elimina el canal de mensajes por completo.
   */
  async disconnect(){
    if(!this.channel) return;
    await this.SUPA.removeChannel(this.channel);
    this.channel = undefined;
  }

}
