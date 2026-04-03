import { Injectable } from '@angular/core';
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { environment } from '../../../environments/environment.development'; //Ojo que estoy importando las de dev

@Injectable({
  providedIn: 'root',
})
export class SupaAuthService {
  private supabase: SupabaseClient;

  constructor(){
    this.supabase = createClient(
      environment.SUPABASE_URL,
      environment.SUPABASE_ANON_KEY
    );
  }

  async login(email: string, pass: string){
    return await this.supabase.auth.signInWithPassword({
      email:email,
      password:pass
    });
  }

  async logOut(){
    return await this.supabase.auth.signOut();
  }

  //Método menos seguro, retorna la data del usuario desde el localStorage o cookies,
  //refrescando la sesión si en necesario.
  //Es más rápido y liviano que getUser. Usar para obtener data del usuario para mostrar en front por ejemplo.
  async getSession(){
    const {data, error} = await this.supabase.auth.getSession();
    return data.session;
  }

  //Retorna el usuario desde el servidor
  //Para confirmar que el usuario está autorizado para hacer algo, valida el JWT local
  //con el del servidor pero es más "pesado".
  async getUser(){
    const {data: {user}} = await this.supabase.auth.getUser();
    return user;
  }

}
