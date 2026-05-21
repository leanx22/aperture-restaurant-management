import { inject, Injectable } from "@angular/core";
import { Message, MessageSendPayload } from "src/app/shared/types/chat/message";
import { SUPABASE_CLIENT } from "src/app/tokens/supabase/supabase.token";

@Injectable({
  providedIn: "root",
})
export class MessageService {
  private readonly supabase = inject(SUPABASE_CLIENT);

  public async sendMessage(payload: MessageSendPayload) {
    const { data, error } = await this.supabase
      .from("chat_messages")
      .insert(payload)
      .select()
      .single();

    if (error || !data) throw new Error("No se pudo enviar el mensaje.");
    return data;
  }

  public async getMessages(conversationId: string): Promise<Message[]> {
    const { data, error } = await this.supabase
      .from("chat_messages")
      .select()
      .eq("conversation_id", conversationId);

    if (error) throw new Error("No se pudo obtener los mensajes.");
    return data || [];
  }

  public listenMessages(
    conversationId: string,
    callback: (payload: any) => void,
  ) {
    const channel = this.supabase
      .channel(`room_${conversationId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "chat_messages",
          filter: `conversation_id=eq.${conversationId}`,
        },
        (payload) => {
          callback(payload);
        },
      )
      .subscribe();

    return channel;
  }
  //public async markAsRead(messageId: string) {}
}
