export interface PendingRequestRow {
  request: ChatRequest;
  photo: string | null;
  name: string | null;
}

export interface ChatRequest {
  id: string;
  dining_session_id: string;
  accepted_by_waiter_id: string | null;
  main_content: string;
  created_at: string;
}

export interface PendingRequestsProcessed extends PendingRequestRow {
  image: string;
}
