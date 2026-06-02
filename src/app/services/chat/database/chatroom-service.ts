import { inject, Injectable } from "@angular/core";
import { ChatRoom, ChatRoomFilters, ChatRoomInsert, ChatRoomOrder } from "src/app/shared/types/chat/chatRoomTypes";
import { SUPABASE_CLIENT } from "src/app/tokens/supabase/supabase.token";

@Injectable({
  providedIn: "root",
})
export class ChatRoomService {
  private readonly SUPA = inject(SUPABASE_CLIENT);
  private readonly TNAME = "chat_rooms";

  /**
   * Crea una nueva sala de chat con estado pendiente.
   * @param payload Datos necesarios para la creación.
   * @returns La chat room creada en la base de datos.
   * @throws Error de supabase en caso de no poder hacer el INSERT.
   */
  public async requestNewChatRoom(payload: ChatRoomInsert): Promise<ChatRoom> {
    const { data, error } = await this.SUPA
    .schema('chat')  
    .from(this.TNAME)
      .insert(
        {
          ...payload,
          status: 'pending',
        }
      )
      .select()
      .single();

    if (error) {
      console.error('Error de SUPABASE al insertar la chat room:', error.message);
      throw new Error("No pudimos enviar tu solicitud. Intentá más tarde");
    }

    if (!data) {
      console.warn("Insert de chat room correcta, pero no se pudo obtener los datos de retorno.");
    }

    return data as ChatRoom;
  }

  /**
   * Trae todas las chatroom de la DDBB. Da la posibilidad de filtrar y ordenar.
   * @param filters Filtros de búsqueda.
   * @param order Si querés ordenar los resultados.
   * @returns Retorna un array de ChatRoom.
   */
  public async getChatRooms(filters?: ChatRoomFilters, order?: ChatRoomOrder): Promise<ChatRoom[]>{
    let query = this.SUPA.schema('chat').from(this.TNAME).select();
    
    if(filters?.user){
      query = query.eq('user_id', filters.user);
    }

    if(filters?.guest){
      query = query.eq('guest_id', filters.guest);
    }

    if(filters?.status){
      query = query.eq('status', filters.status);
    }

    if(filters?.waiter){
      query = query.eq('waiter_id', filters.waiter);
    }

    if(filters?.table){
      query = query.eq('table_id', filters.table);
    }

    if(order){
      query = query.order(order.column, {ascending: order.ascending ?? true});
    }

    const {data, error} = await query;

    if(error){
      console.error('Error de SUPABASE al obtener las chat rooms:', error.message);
      throw new Error("No pudimos obtener las salas de chat, intentá más tarde.");
    }

    return data as ChatRoom[];
  }

  /**
   * Relaciona un mozo a la request.
   * @param requestId ID de la solicitud.
   * @param waiterId Mozo a relacionar/asignar.
   * @param updateStaus Indica si se debe actualizar el estado de la solicitud a 'active' automáticamente.
   * Por defecto es VERDADERO.
   * @returns La informacion de la solicitud actualizada.
   * @throws Error de supabase.
   */
  public async assignWaiterToRoom(chatRoomId: string, waiterId: string, updateStatus: boolean = true): Promise<ChatRoom> {
    const updatePayload: any = { waiter_id: waiterId };
    if (updateStatus) {
      updatePayload.status = 'active';
    }

    const { data, error } = await this.SUPA
    .schema('chat')  
    .from(this.TNAME)
      .update(updatePayload)
      .eq("id", chatRoomId)
      .is("waiter_id", null) //Para evitar re-asignaciones
      .select()
      .single();

    if(error){
      console.error("Error de supabase al intentar asignar el mozo a una chat room: ",error.message);
      throw new Error("No se pudo asignar el mozo a la solicitud. Intentá más tarde.");
    }
    
    if(!data){
      console.warn("Se asignó el mozo a la room en supabase. Pero no se pudo obtener los datos para el retorno.");
    }

    return data as ChatRoom;
  }

  /**
   * Actualiza el estado de la solicitud.
   * NO realiza validaciones, se confía que el cambio tenga sentido.
   * @param requestId Request a actualizar.
   * @param status Nuevo estado.
   * @throws Error de supabase.
   */
  public async updateRequestStatus(chatRoomId: string, status: 'pending' | 'active' | 'closed'){
    const { data, error } = await this.SUPA
    .schema('chat')  
    .from(this.TNAME)
      .update({ status: status })
      .eq("id", chatRoomId)

    if(error){
      console.error("Error de supabase al actualizar de estado del chat room: ",error.message);
      throw new Error("La consulta te fué asignada, pero no pudimos actualizar su estado. Deberías llamar al programador.");
    }
  }

  /**
   * Averigua si el usuario tiene una sala de chat activa o en espera
   * @param user_id Usuario a consultar.
   * @param is_guest Si el usuario es un invitado.
   * @returns Verdadero si el usuario tiene salas de chat activas o en espera de aprobación.
   * @throws Errores de supabase al consultar o error interno.
   */
  public async hasActiveOrPendingChatRoom(user_id: string, is_guest: boolean): Promise<boolean>{
    let userRooms: ChatRoom[] = [];
    
    if(!is_guest){
      userRooms = await this.getChatRooms({user: user_id});
    }

    if(is_guest){
      userRooms = await this.getChatRooms({guest: user_id});
    }

    return userRooms.some((room) => {
      if(room.status === 'active' || room.status === 'pending') return true;
      return false;
    });
      
  }

  public async getActiveOrPendingRoom(user_id: string, is_guest: boolean): Promise<ChatRoom | null> {
    const userRooms = is_guest
      ? await this.getChatRooms({ guest: user_id })
      : await this.getChatRooms({ user: user_id });

    const room = userRooms.find((room) => room.status === 'active' || room.status === 'pending');
    return room ?? null;
  }

  public async getUserRoomStatus(user_id:string, is_guest:boolean): Promise<'active' | 'pending' | 'closed'| null> {
    const userRooms = is_guest
      ? await this.getChatRooms({ guest: user_id })
      : await this.getChatRooms({ user: user_id });

    const room = userRooms.find((room) =>
      room.status === 'active' ||
      room.status === 'pending' ||
      room.status === 'closed'
    );

    return room?.status ?? null;
  }

}
