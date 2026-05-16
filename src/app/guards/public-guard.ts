import { inject } from '@angular/core';
import { CanActivateFn, RedirectCommand, Router } from '@angular/router';
import { SupaAuthService } from '../services/auth/supa-auth-service';
import { SUPABASE_CLIENT } from '../tokens/supabase/supabase.token';

export const publicGuard: CanActivateFn = async (route, state) => {
  const router = inject(Router);
  const supaAuthService = inject(SupaAuthService);
  const supabase = inject(SUPABASE_CLIENT);

  try {
    const session = await supaAuthService.getSession();
    const user = session?.user;

    //Si no hay una sesión activa, pasa.
    if (!user) return true;

    //Si es invitado
    if (await supaAuthService.isGuest()) {
      console.warn("El usuario es un invitado.");
      return new RedirectCommand(router.parseUrl('/cliente'));
    }

    //Redirección dependiendo de cada rol.
    const role = await supaAuthService.getUserRole();

    if (role === 'supervisor' || role === 'admin') {
      return new RedirectCommand(router.parseUrl('/admin'));
    }

    if (role === 'cliente') {
      const { data: profile } = await supabase
      .from('users') 
      .select('status')
      .eq('id', user.id)
      .single();

      if (profile?.status === 'pending' || profile?.status === 'banned') {
        await supaAuthService.logOut();
        return new RedirectCommand(router.parseUrl('/login'));
      }

      return new RedirectCommand(router.parseUrl('/cliente'));
    }

    const rolesEmpleados = ['metre', 'mozo', 'cocinero', 'cantinero'];
    if (rolesEmpleados.includes(role)) {
      return new RedirectCommand(router.parseUrl(`/${role}`));
    }
    throw new Error("La sesión no cuenta con ningún rol.");
  } catch (error) {
    console.error('Error en Public Guard:', error);
    return false;
    //return new RedirectCommand(router.parseUrl('/error'));
  }
};
