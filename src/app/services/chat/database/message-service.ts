import { inject, Injectable } from "@angular/core";
import { Message, MessageFilters, MessageInsert, MessageOrder } from "src/app/shared/types/chat/messageTypes";
import { SUPABASE_CLIENT } from "src/app/tokens/supabase/supabase.token";

@Injectable({
  providedIn: "root",
})
export class MessageService {
  private readonly SUPA = inject(SUPABASE_CLIENT);
  private readonly TNAME = "room_messages";


  /**
   * Crea e inserta un mensaje en la base de datos.
   * @param payload Datos necesarios para la operación.
   * @returns El mensaje creado en la base de datos.
   * @throws Error de supabase al realizar INSERT.
   */
  public async createMessage(payload: MessageInsert): Promise<Message> {
    const { data, error } = await this.SUPA
    .schema('chat')  
    .from(this.TNAME)
      .insert(payload)
      .select()
      .single();

    if(error){
      console.error("Error al intentar insertar el mensaje en supabase: ",error.message);
      throw new Error("No se pudo enviar el mensaje. Intentá más tarde.");
    }

    if (!data){
      console.warn("Se insertó el mensaje en supabase, pero no se pudo obtener los datos para el retorno.");
    }
    return data as Message;
  }

  /**
   * Para obtener todos los mensajes. Da la posibilidad de filtrar y ordenar.
   * @param filters Filtros
   * @param order Orden
   * @returns Listado de mesajes.
   * @throws Error de supabase si no se pueden obtener los mensajes.
   */
  public async getMessages(filters?: MessageFilters, order?: MessageOrder): Promise<Message[]> {

    let query = this.SUPA.schema('chat').from(this.TNAME).select();
    
    if (filters?.room_ids?.length) {
      query = query.in("room_id", filters.room_ids);
    }

    if(filters?.sender_id){
      query = query.eq('sender_id', filters.sender_id);
    }

    if(filters?.sender_role){
      query = query.eq('sender_role', filters.sender_role);
    }

    if (filters?.created_at_gte) {
      query = query.gte('created_at', filters.created_at_gte);
    }

    if (filters?.created_at_lte) {
      query = query.lte('created_at', filters.created_at_lte);
    }

    if(order){
      query = query.order(order.column, {ascending: order.ascending ?? true});
    }

    const {data, error} = await query;

    if(error){
      console.error('Error de SUPABASE al obtener mensajes:', error.message);
      throw new Error("No pudimos obtener los mensajes, intentá más tarde.");
    }

    return data as Message[];    
  }

}
