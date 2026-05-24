export type MessageDB = {
  id: string,
  created_at: string,
  sender_id: string,
  content: string,
  request_id: string,
  sender_type: 'mozo' | 'cliente',
}

export type MessageCreatePayload = Omit<MessageDB, 'id' | 'created_at'>;
