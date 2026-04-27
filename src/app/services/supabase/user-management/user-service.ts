import { inject, Injectable } from '@angular/core';
import { createClient } from '@supabase/supabase-js';
import { environment } from 'src/environments/environment';
import { SupaStorageService } from '../storage/supa-storage-service';


export interface UserFormData {
    firstName: string;
    lastName: string;
    email: string;
    dni: number;
    cuil?: number;
    password: string;
    photo: Blob;
    role: string
}

@Injectable({
  providedIn: 'root',
})
export class UserService {
  private SupaStorageService = inject(SupaStorageService); 

  private supabase = createClient(
    environment.supabaseUrl,
    environment.supabaseAnonKey
  );

 async signUp(payload: UserFormData, bucketName: string, photoFileName: string) {
  let uploadedFilePath = "";

  try {
    // 1. Subir imagen
    const uploadResponse = await this.SupaStorageService.uploadImage(bucketName, payload.photo, photoFileName);
    uploadedFilePath = uploadResponse.path; 
    
    // 2. Crear usuario en Auth
    const { data, error: authError } = await this.supabase.auth.signUp({
      email: payload.email,
      password: payload.password,
      options: {
        data: {
          first_name: payload.firstName,
          last_name: payload.lastName,
          dni: payload.dni,
          photo: uploadedFilePath,
          role: payload.role,
        },
      },
    });

    
    if(payload.cuil){
      const result = await this.supabase
      .from('employees')
      .insert({
        user_id:data.user?.id,
        cuil:payload.cuil
      });

      if(result.error) throw new Error("No se pudo dar de alta como EMPLEADO!");

    }

    // Supabase Auth no lanza excepción por errores de validación, devuelve un objeto error
    if (authError) throw authError;

    return data; 

  } catch (error: any) {

    if (uploadedFilePath) {
      try {
        await this.SupaStorageService.deleteImages([uploadedFilePath], bucketName);
      } catch (deleteError) {
        console.error('Error crítico: No se pudo limpiar la foto huérfana', deleteError);
      }
    }

    throw error; 
  }
}

}    