export interface MessageSendPayload {
  conversation_id: string;
  content: string;
  sender_type: string;
  sender_id: string;
}

export interface Message extends MessageSendPayload {
  id: string;
  created_at: string;
}
