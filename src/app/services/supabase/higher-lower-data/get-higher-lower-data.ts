import { Injectable, inject } from '@angular/core';
import { SUPABASE_CLIENT } from 'src/app/tokens/supabase/supabase.token';

export interface HigherLowerItem {
  id: number;
  title: string;
  count: number;
  created_at?: string;
}


@Injectable({
  providedIn: 'root',
})
export class HigherLowerDataService {
  private supabase = inject(SUPABASE_CLIENT);
  private tableName = 'higher_lower_items';

  /**
   * Obtiene 5 ítems aleatorios para el juego llamando a la función RPC.
   * Al estar bajo RLS, requiere que el usuario esté autenticado.
   */
  async getRandomItems(limit: number = 5): Promise<{ success: boolean; data: HigherLowerItem[] | null }> {
    const { data, error } = await this.supabase
      .rpc('get_random_higher_lower_items', { sample_size: limit });

    if (error) {
      console.error('Error al obtener ítems aleatorios:', error.message);
      return { success: false, data: null };
    }

    return { success: true, data: data as HigherLowerItem[] };
  }

}