  export type Message = {
    id: string,
    room_id: string,
    sender_id: string,
    sender_role: 'admin' | 'supervisor' | 'metre' |'mozo' | 'cocinero' | 'cantinero' | 'cliente' | 'invitado',
    content: string,
    created_at: string,
  }

  export type MessageInsert = Omit<Message, 'id' | 'created_at'>;

  export type MessageFilters = {
    room_ids?: string[],
    sender_id?: string,
    sender_role?: 'admin' | 'supervisor' | 'metre' |'mozo' | 'cocinero' | 'cantinero' | 'cliente' | 'invitado',
    created_at_gte?: string;
    created_at_lte?: string;
  }

  export type MessageOrder = {
    column: keyof Message,
    ascending?: boolean
  }