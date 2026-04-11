import { Injectable } from '@angular/core';
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { processLock } from '@supabase/auth-js';
import { environment } from '../../../environments/environment';

let supabaseClient: SupabaseClient | null = null;
let createSupabaseClient = createClient;

export function resetSupaAuthClientForTests() {
  supabaseClient = null;
  createSupabaseClient = createClient;
}

export function setCreateSupabaseClientForTests(factory: typeof createClient) {
  createSupabaseClient = factory;
}

function getMissingConfigMessage() {
  return 'Supabase no esta configurado. Revisá src/environments/environment*.ts';
}

@Injectable({
  providedIn: 'root',
})
export class SupaAuthService {
  constructor() { }

  isConfigured() {
    return !!environment.supabaseUrl && !!environment.supabaseAnonKey;
  }

  private getOrCreateClient() {
    if (supabaseClient) {
      return supabaseClient;
    }

    if (!this.isConfigured()) {
      throw new Error(getMissingConfigMessage());
    }

    // Con esto mantenemos una sola instancia del cliente para evitar duplicidad.
    supabaseClient = createSupabaseClient(environment.supabaseUrl, environment.supabaseAnonKey, {
      auth: {
        storageKey: 'aperture-auth',
        lock: processLock
      }
    });

    return supabaseClient;
  }

  async login(email: string, pass: string) {
    return this.getOrCreateClient().auth.signInWithPassword({
      email,
      password: pass
    });
  }

  async logOut() {
    return this.getOrCreateClient().auth.signOut();
  }

  // Metodo menos seguro: retorna la sesion local y refresca si hace falta.
  async getSession() {
    const { data } = await this.getOrCreateClient().auth.getSession();
    return data.session;
  }

  // Retorna el usuario desde el servidor y sirve para validar auth real.
  async getUser() {
    const {
      data: { user },
    } = await this.getOrCreateClient().auth.getUser();
    return user;
  }
}
