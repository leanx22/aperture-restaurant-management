import { inject, Injectable } from "@angular/core";
import { Conversation } from "src/app/shared/types/chat/conversation";
import { SUPABASE_CLIENT } from "src/app/tokens/supabase/supabase.token";

@Injectable({
  providedIn: "root",
})
export class ConversationService {
  private readonly supabase = inject(SUPABASE_CLIENT);

  public async createConversation(
    chat_request_id: string,
  ): Promise<Conversation> {
    const { data, error } = await this.supabase
      .from("client_waiter_conversations")
      .insert({ chat_request_id: chat_request_id })
      .select()
      .single();

    if (error || !data) throw new Error("No se pudo crear la conversación.");
    return data;
  }

  public async getConversation(conversationId: string): Promise<Conversation> {
    const { data, error } = await this.supabase
      .from("client_waiter_conversations")
      .select()
      .eq("id", conversationId)
      .single();

    if (error || !data) throw new Error("No se pudo obtener la conversación.");
    return data;
  }

  public async getActiveConversationByRequest(
    chat_request_id: string,
  ): Promise<Conversation[]> {
    const { data, error } = await this.supabase
      .from("client_waiter_conversations")
      .select()
      .eq("chat_request_id", chat_request_id)
      .is("closed_at", null);

    if (error) throw new Error("No se pudo obtener la conversación.");
    return data || [];
  }

  public async closeConversation(
    conversationId: string,
  ): Promise<Conversation> {
    const { data, error } = await this.supabase
      .from("client_waiter_conversations")
      .update({ closed_at: new Date().toISOString() })
      .eq("id", conversationId)
      .select()
      .single();

    if (error || !data) throw new Error("No se pudo cerrar la conversación.");
    return data;
  }
}
