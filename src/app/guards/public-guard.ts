import { inject } from '@angular/core';
import { CanActivateFn, RedirectCommand, Router } from '@angular/router';
import { SupaAuthService } from '../services/auth/supa-auth-service';

export const publicGuard: CanActivateFn = async (route, state) => {
  const router = inject(Router);
  const supaAuthService = inject(SupaAuthService);

  try {
    const session = await supaAuthService.getSession();
    const user = session?.user;

    // 1. Si NO hay usuario, puede entrar libremente (al Login)
    if (!user) {
      return true;
    }

    // 2. Si HAY usuario, extraemos su rol para sacarlo del Login
    const role = user.user_metadata?.['role'] || null;

    // 3. Redirección inteligente según el rol
    // (Dueño y Supervisor)
    if (role === 'supervisor' || role === 'dueño') {
      return new RedirectCommand(router.parseUrl('/admin'));
    }

    // (Clientes)
    if (role === 'cliente' || role === 'anonimo') {
      return new RedirectCommand(router.parseUrl('/cliente'));
    }

    // (Empleados: mozo, metre, cocinero, cantinero)
    const rolesEmpleados = ['metre', 'mozo', 'cocinero', 'cantinero'];
    if (rolesEmpleados.includes(role)) {
      return new RedirectCommand(router.parseUrl(`/${role}`));
    }

    return true;

  } catch (error) {
    console.error('Error en Public Guard:', error);
    return true;
  }
};