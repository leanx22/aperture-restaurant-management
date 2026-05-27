import { inject, Injectable } from "@angular/core";
import { MessageDB, MessageCreatePayload } from "src/app/shared/types/chat/messageTypes";
import { SUPABASE_CLIENT } from "src/app/tokens/supabase/supabase.token";

@Injectable({
  providedIn: "root",
})
export class MessageService {
  private readonly supabase = inject(SUPABASE_CLIENT);

  /**
   * Crea e inserta el mensaje en la base de datos.
   * @param payload Datos necesarios para la operación.
   * @returns El mensaje creado en la base de datos.
   * @throws Error de supabase al realizar INSERT o si no puede obtener el mensaje creado.
   */
  public async sendMessage(payload: MessageCreatePayload): Promise<MessageDB> {
    const { data, error } = await this.supabase
      .from("chat_messages")
      .insert(payload)
      .select()
      .single();

    if(error){
      console.error("Error en el INSERT del mensaje en supabase");
      console.error('message:', error.message);
      console.error('code:', error.code);
      console.error('details:', error.details);
      console.error('hint:', error.hint);
      throw new Error("No se pudo enviar el mensaje.");
    }

    if (!data){
      console.warn("Se realizó el INSERT del mensaje, pero no se pudo obtener los datos para el retorno.");
      throw new Error("Mensaje enviado. Pero no se pudo obtener los datos.");
    }
    return data;
  }

  public async getMessages(request_id: string): Promise<MessageDB[]> {
    const { data, error } = await this.supabase
      .from("chat_messages")
      .select()
      .eq("request_id", request_id);

    if (error) throw new Error("No se pudo obtener los mensajes.");
    return data || [];
  }
}
