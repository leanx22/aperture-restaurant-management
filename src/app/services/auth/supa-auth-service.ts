import { inject, Injectable } from '@angular/core';
import { SUPABASE_CLIENT } from 'src/app/tokens/supabase/supabase.token';

@Injectable({
  providedIn: 'root',
})
export class SupaAuthService {
  private supabase = inject(SUPABASE_CLIENT);
  
  constructor() { }

  async login(email: string, pass: string) {
    return this.supabase.auth.signInWithPassword({
      email,
      password: pass
    });
  }

  async logOut() {
    return this.supabase.auth.signOut();
  }

  // Metodo menos seguro: retorna la sesion local y refresca si hace falta.
  async getSession() {
    const { data } = await this.supabase.auth.getSession();
    return data.session;
  }

  // Retorna el usuario desde el servidor y sirve para validar auth real.
  async getUser() {
    const {
      data: { user },
    } = await this.supabase.auth.getUser();
    return user;
  }

  /**
   * Consulta el rol del negocio del usuario al JWT de la sesión.
   * @returns El rol de negocio del usuario
   */
  async getUserRole(){
    const session = await this.getSession();
    const accessToken = session?.access_token;

    if(!accessToken) return "no_role_defined";

    try {
      const payloadBase64 = accessToken.split('.')[1];
      const decodedJson = atob(payloadBase64);
      const decodedPayload = JSON.parse(decodedJson);
      return decodedPayload.app_metadata?.role;     
    } catch (err) {
      console.error('Error decoding JWT:', err);
      return "no_role_defined";
    }
  }
}
