export type Message = {
  id: string,
  room_id: string,
  sender_id: string,
  sender_role: 'admin' | 'supervisor' | 'metre' |'mozo' | 'cocinero' | 'cantinero' | 'cliente' | 'invitado'
  content: string,
  created_at: string,
}

export type MessageInsert = Omit<Message, 'id' | 'created_at'>;
