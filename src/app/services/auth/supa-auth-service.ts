import { inject, Injectable } from '@angular/core';
import { GuestRegistrationPayload } from 'src/app/shared/types/user/GuestTypes';
import { SUPABASE_CLIENT } from 'src/app/tokens/supabase/supabase.token';
import { NotificationService } from '../notifications/notification-service';
import { Session, User } from '@supabase/supabase-js';
@Injectable({
  providedIn: 'root',
})
export class SupaAuthService {
  private supabase = inject(SUPABASE_CLIENT);
  private notification = inject(NotificationService);

  constructor() { }

  async login(email: string, pass: string) {
    return this.supabase.auth.signInWithPassword({
      email,
      password: pass
    });
  }

  async logOut() {
    try{
      const session = await this.getSession();
      const user = session?.user;

      this.notification.unbindUser();
      this.supabase.removeAllChannels(); //Utilizado para cerrar todos los realtime.

      if(user?.is_anonymous){
        const {error} = await this.supabase.rpc('delete_current_user');
        if(error) throw new Error('Error al eliminar usuario invitado: '+error.message);
      }

      return await this.supabase.auth.signOut().catch(()=>{
        console.warn("Se intenta cerrar la sesión de un usuario inexistente. No queda ninguna sesión activa.");
      });

    }catch(error){
      console.error('Error en logOut: ',error);
      throw error;
    }
  }

  // Metodo menos seguro: retorna la sesion local y refresca si hace falta.
  async getSession(): Promise<Session|null> {
    const { data } = await this.supabase.auth.getSession();
    return data.session;
  }

  // Retorna el usuario desde el servidor y sirve para validar auth real.
  async getUser(): Promise<User|null> {
    const {
      data: { user },
    } = await this.supabase.auth.getUser();
    return user;
  }

  /**
   * Consulta el rol del negocio del usuario al JWT de la sesión.
   * @returns El rol de negocio del usuario
   */
  async getUserRole():Promise<'admin' | 'supervisor' | 'metre' |'mozo' | 'cocinero' | 'cantinero' | 'cliente' | 'invitado'|'no_role_defined'>{
    const session = await this.getSession();
    if(session?.user.is_anonymous){
      return 'invitado';
    }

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

  /**
   * Registra un nuevo usuario anónimo, vinculándole un nombre e imagen mediante un trigger en la DB.
   * @param payload Información necesaria para iniciar como anónimo.
   * @returns Data de la sesión.
   */
  async signInAsGuest(payload: GuestRegistrationPayload){
    const authResponse = await this.supabase.auth.signInAnonymously({
      options:{
        data:{
          name:payload.name,
          image_path:payload.image_path
        }
      }
    });
    if(authResponse.error) throw new Error("Error al intentar iniciar sesión como anónimo.");
    return authResponse.data;
  }

  /**
   * Permite saber si la sesión actual pertenece a un usuario que accedió de forma anónima.
   * Si no hay ninguna sesión activa, lanza una exception.
   * @returns TRUE si el usuario es anónimo, FALSE en caso contrario.
   */
  async isGuest(){
    const session = await this.getSession();
    if(!session) throw new Error("No hay ninguna sesión activa!");
    
    if(session.user.is_anonymous) return true;
    return false;
  }
}
