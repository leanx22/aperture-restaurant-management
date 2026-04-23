import { Injectable } from '@angular/core';
import { createClient } from '@supabase/supabase-js';
import { environment } from 'src/environments/environment';


export interface UserFormData {
    firstName: string;
    lastName: string;
    email: string;
    dni: number;
    cuil?: number;
    password: string;
    photo: Blob | string | null;
    role: string
}

@Injectable({
  providedIn: 'root',
})
export class UserRegister {
  private supabase = createClient(
    environment.supabaseUrl,
    environment.supabaseAnonKey
  );

  async signUp(payload: UserFormData) {
    const { data, error } = await this.supabase.auth.signUp({
      email: payload.email,
      password: payload.password,
      options: {
        data: {
          first_name: payload.firstName,
          last_name: payload.lastName,
          dni: payload.dni,
          cuil: payload.cuil ?? null,
          photo: payload.photo,
          role: payload.role,
        },
      },
    });

    if (error) throw error;
    return data;
  }
}