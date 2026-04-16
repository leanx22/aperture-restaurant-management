import { InjectionToken } from '@angular/core';
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { processLock } from '@supabase/auth-js';
import { environment } from '../../../environments/environment';

export const SUPABASE_CLIENT = new InjectionToken<SupabaseClient>('SupabaseClient', {
  providedIn: 'root',
  factory: () => {
    if (!environment.supabaseUrl || !environment.supabaseAnonKey) {
      throw new Error('Supabase no esta configurado. Revisá src/environments/environment*.ts');
    }

    return createClient(environment.supabaseUrl, environment.supabaseAnonKey, {
      auth: {
        storageKey: 'aperture-auth',
        lock: processLock
      }
    });
  }
});