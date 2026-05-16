import { inject, Injectable } from '@angular/core';
import { SUPABASE_CLIENT } from 'src/app/tokens/supabase/supabase.token';
import { SupaStorageService } from '../supabase/storage/supa-storage-service';
import { PendingClient } from 'src/app/shared/types/client/ClientTypes';

@Injectable({
  providedIn: 'root',
})
export class PendingCustomerService {
  private supabase = inject(SUPABASE_CLIENT);
  private supaStorage = inject(SupaStorageService);

  private tableName = 'users';
  private photoBucket = 'profile-photos';

  async getPendingClients(): Promise<PendingClient[]> {
    const { data, error } = await this.supabase
      .from(this.tableName)
      .select('id, first_name, last_name, email, photo, status')
      .eq('role', 'cliente')
      .eq('status', 'pending')
      .order('created_at', { ascending: false });

    if (error) throw error;
    if (!data || data.length === 0) return [];

    const clients: PendingClient[] = [];
    for (const row of data) {
      let photoUrl = row.photo;
      if (!row.photo.includes('http')) {
        photoUrl = (await this.supaStorage.getUrlFromPath(this.photoBucket, row.photo)).data?.publicUrl || '';
      }

      clients.push({
        id: row.id,
        firstName: row.first_name,
        lastName: row.last_name,
        email: row.email,
        photoUrl: photoUrl,
        status: row.status,
      });
    }
    return clients;
  }

  async approveClient(id: string): Promise<void> {
    const { error } = await this.supabase
      .from(this.tableName)
      .update({ status: 'approved' })
      .eq('id', id);

    if (error) throw error;
  }

  async rejectClient(id: string): Promise<void> {
    const { error } = await this.supabase
      .from(this.tableName)
      .update({ status: 'banned' })
      .eq('id', id);

    if (error) throw error;
  }

  async getClientStatus(id: string): Promise<string | null> {
    const { data, error } = await this.supabase
      .from(this.tableName)
      .select('status')
      .eq('id', id)
      .single();

    if (error) return null;
    return data?.status ?? null;
  }
}
