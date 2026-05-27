import { Injectable, signal, inject } from '@angular/core';
import { RealtimeChannel } from '@supabase/supabase-js';
import { MessageDB } from 'src/app/shared/types/chat/messageTypes';
import { SUPABASE_CLIENT } from 'src/app/tokens/supabase/supabase.token';

@Injectable({
  providedIn: 'root',
})
export class ChatRealtimeService {
  private supabase = inject(SUPABASE_CLIENT);
  private channel?: RealtimeChannel;
  chatMessages = signal<Record<string, MessageDB[]>>({});

  /**
   * Actualiza la signal que tiene todos los mensajes.
   * @param message Nuevo mensaje a añadir.
   */
  private addMessage(message: MessageDB){
    this.chatMessages.update((current) => {
      const requestId = message.request_id;
      const existingMessages = current[requestId] ?? [];
      
      if(existingMessages.some((m)=>m.id === message.id)){
        return current;
      }
      
      return{
        ...current,
        [requestId]: [...existingMessages, message]
      }
    });
  }

  /**
   * Carga los mensajes anteriores de la conversación.
   * @param requestId Request
   */
  public async loadPrevMessages(requestId: string): Promise<void> {
    const { data, error } = await this.supabase
      .from('chat_messages')
      .select('*')
      .eq('request_id', requestId)
      .order('created_at', { ascending: true });

    if (error) {
      throw error;
    }

    const messages = data ?? [];

    this.chatMessages.update((current) => ({
      ...current,
      [requestId]: messages,
    }));
  }

  /**
   * Suscribe al usuario al realtime de los mensajes.
   * Esto hace que la signal chatMessages comience a actualizarse.
   * @returns 
   */
  connect(){
    if(this.channel)return;

    this.channel = this.supabase
    .channel('chat-realtime')
    .on(
      'postgres_changes',
      {
        event: 'INSERT',
        schema: 'public',
        table: 'chat_messages'
      },
      (payload)=>{
        this.addMessage(payload.new as MessageDB);       
      }
    ).subscribe();
  }

  /**
   * Elimina el canal de mensajes por completo.
   */
  async disconnect(){
    if(!this.channel) return;
    await this.supabase.removeChannel(this.channel);
    this.channel = undefined;
  }

}
