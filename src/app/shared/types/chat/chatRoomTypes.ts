  export type ChatRoom={
    id: string,
    user_id: string | null,
    guest_id: string | null,
    head_message: string,
    table_id: number,
    waiter_id: string|null,
    status: 'pending' | 'active' | 'closed'
    created_at: string,
  }

  export type ChatRoomInsert = Omit<ChatRoom, 
  'id' |
  'waiter_id'|
  'status'|
  'created_at'>

  export type ChatRoomCardView = {
    chat_room_id: string,
    client_name: string,
    client_photo_url: string,
    table_id: number,
    head_message: string,
    waiter_assigned: boolean, // ?
    waiter_id: string | null,
    status: 'pending' | 'active' | 'closed',
    created_at: string
  }

  export type ChatRoomFilters = {
    user?: string,
    guest?: string,
    table?: number,
    waiter?: string,
    status?: 'pending' | 'active' | 'closed'
  }

  export type ChatRoomOrder = {
    column: keyof ChatRoom,
    ascending?: boolean
  }