import { Injectable, inject } from '@angular/core';
import { SUPABASE_CLIENT } from 'src/app/tokens/supabase/supabase.token';
import { SupaStorageService } from '../storage/supa-storage-service';

export type TableType = 'vip' | 'standard' | 'low_movility';
export type TableStateType = 'occupied' | 'waiting' | 'available';

export interface Table {
  id: number;
  capacity: number;
  table_type: TableType;
  table_state_type: TableStateType;
  photo: string; // En la DB siempre es string (la ruta)
}

export interface TableCreateRequest extends Omit<Table, 'photo'> {
  photo: Blob;
}

@Injectable({
  providedIn: 'root',
})
export class TableService {
  private supabase = inject(SUPABASE_CLIENT);
  private supaStorageService = inject(SupaStorageService);
  private productsTableName = "tables"

  async createNewTable(request: TableCreateRequest, bucketName: string, photoFileName: string): Promise<{ success: boolean; data: Table | string }> {
    // Local al request: el servicio es singleton (providedIn: 'root') y dos altas
    // concurrentes con un campo de instancia se pisarían el path.
    let uploadedFilePath = "";

    try {
      const fileName = `${photoFileName}_${Date.now()}`;
      const uploadResponse = await this.supaStorageService.uploadImage(bucketName, request.photo, fileName);
      uploadedFilePath = uploadResponse.path;
    } catch (error) {
      return { success: false, data: "Error al intentar subir la foto" };
    }

    const tableToInsert: Table = {
      ...request,
      photo: uploadedFilePath
    };

    const { data, error } = await this.supabase
      .from(this.productsTableName)
      .insert([tableToInsert])
      .select()
      .single();

    if (error) {
      // Limpieza condicional: solo borramos lo que efectivamente se subió en este request.
      // deleteImages devuelve { data, error } sin lanzar, hay que chequear .error explícitamente
      // para no quedar con fotos huérfanas si la limpieza falló silenciosamente.
      const cleanup = await this.supaStorageService.deleteImages([uploadedFilePath], bucketName);
      if (cleanup.error) {
        return { success: false, data: 'Error crítico: No se pudo limpiar la foto huérfana' };
      }
      return { success: false, data: error.message };
    }

    return { success: true, data: data }
  }

  //Revisar y alterar dependiendo de la implementación:
  async getTableInfoById(id: number): Promise<{ success: boolean; data: Table | null }> {
    const { data, error } = await this.supabase
      .from(this.productsTableName)
      .select('*')
      .eq('id', id)
      .maybeSingle();

    if (error) {
      console.error('Error getTableInfoById:', error.message);
      return { success: false, data: null };
    }
    return { success: true, data };
  }

  async getAllTables(): Promise<{ success: boolean; data: Table[] | null }> {
    const { data, error } = await this.supabase
      .from(this.productsTableName)
      .select('*')
      .order('id', { ascending: true });

    if (error) {
      console.error('Error getAllTables:', error.message);
      return { success: false, data: null };
    }
    return { success: true, data };
  }

  async getAllAvailableTables(): Promise<{ success: boolean; data: Table[] | null }> {
    const { data, error } = await this.supabase
      .from(this.productsTableName)
      .select('*')
      .eq('table_state_type', 'available') // Filtro directo
      .order('id', { ascending: true });

    if (error) {
      console.error('Error getAllAvailableTables:', error.message);
      return { success: false, data: null };
    }
    return { success: true, data };
  }

  async setTableState(id: number, newState: TableStateType): Promise<{ success: boolean }> {
    const { error } = await this.supabase
      .from(this.productsTableName)
      .update({ table_state_type: newState }) // Solo actualizamos esta columna
      .eq('id', id);

    if (error) {
      console.error('Error setTableState:', error.message);
      return { success: false };
    }
    return { success: true };
  }

  /**
   * Busca las mesas que estén libres y cumplan con las características buscadas.
   * @param party_size Tamaño de mesa mínimo necesario.
   * @param type Tipo de mesa buscada.
   * @returns Lista con todas las mesas que cumplan los requisitos, ordenadas por capacidad.
   */
  async findAvailableTable(party_size: number, type: TableType): Promise<Table[]> {
    const { data, error } = await this.supabase
      .from(this.productsTableName)
      .select('*')
      .eq('table_state_type', 'available')
      .gte('capacity', party_size)
      .eq('table_type', type)
      .order('capacity', { ascending: true });

    if (error) {
      return [];
    }

    return data;
  }

  /**
   * Elimina una mesa (Extra por utilidad)
   
  async deleteTable(id: number): Promise<{ success: boolean }> {
    const { error } = await this.supabase
      .from(this.productsTableName)
      .delete()
      .eq('id', id);

      if (error) {
      console.error('Error deleteTable:', error.message);
      return { success: false };
    }
    return { success: true };
  }
    */

}

