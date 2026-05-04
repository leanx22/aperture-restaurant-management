export interface NewSessionPayload {

    table_id: number,
    client_id: string | null,
    guest_id: string | null,

}

export interface DiningSession extends NewSessionPayload{
    waiter_id: string | null,
    id: string,
    started_at: string,
    ended_at: string | null,
}