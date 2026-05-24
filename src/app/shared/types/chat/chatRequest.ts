export type ChatRequestDB={
  id: string,
  dining_session_id: string,
  accepted_by_waiter_id: string | null,
  created_at: string,
  main_message: string,
  status: 'pending' | 'active' | 'closed'
}

export type ChatRequestCreationPayload = Omit<ChatRequestDB, 
'id' | 
'created_at'|
'accepted_by_waiter_id'|
'status'>

export type ChatRequestCardView = {
  id: string,
  status: 'pending' | 'active' | 'closed',
  sender_display_name: string,
  sender_photo_url: string,
  table_number: number,
  created_at: string,
  main_message: string
}