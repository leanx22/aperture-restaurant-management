export type WaitlistStatus = 'waiting' | 'assigned' | 'cancelled' | 'completed';

export interface NewWaitlistEntryPayload {
  client_id: string | null;
  guest_id: string | null;
  display_name: string;
  photo_path: string | null;
  party_size: number;
}

export interface WaitlistEntry extends NewWaitlistEntryPayload {
  id: string;
  status: WaitlistStatus;
  assigned_table_id: number | null;
  assigned_at: string | null;
  created_at: string;
}
