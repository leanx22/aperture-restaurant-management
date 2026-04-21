import { CanActivateFn, RedirectCommand, Router } from '@angular/router';
import { SupaAuthService } from '../services/auth/supa-auth-service';
import { inject } from '@angular/core';

export const publicGuard: CanActivateFn = async (route, state) => {
  const router = inject(Router);
  const supaAuthService = inject(SupaAuthService);  
  const homePath = router.parseUrl("/login");
  
  try {
    const userSession = await supaAuthService.getSession();

    // 1. Si no hay usuario, puede acceder al login.
    if (!userSession?.user) {
      return true;
    }

    // 2. Si hay usuario, extraemos el rol de user_metadata
    const user = userSession.user;
    const role = user.user_metadata?.['role'] || null;

    // 3. Lógica de redirección basada en el rol
    
    if (role === 'supervisor' || role === 'dueño') {
      return new RedirectCommand(router.parseUrl('/admin'));
    }
    // 1. Dueño y Supervisor comparten la ruta admin
    if (role === 'supervisor' || role === 'dueño') {
      return new RedirectCommand(router.parseUrl('/admin'));
    }

    // 2. Empleados con rutas específicas
    if (role === 'metre') {
      return new RedirectCommand(router.parseUrl('/metre'));
    }

    if (role === 'mozo') {
      return new RedirectCommand(router.parseUrl('/mozo'));
    }

    if (role === 'cocinero') {
      return new RedirectCommand(router.parseUrl('/cocinero'));
    }

    if (role === 'cantinero') {
      return new RedirectCommand(router.parseUrl('/cantinero'));
    }

    // 3. Clientes (Registrados y Anónimos)
    if (role === 'cliente' || role === 'anonimo') {
      return new RedirectCommand(router.parseUrl('/cliente'));
    }

  } catch (error) {
    console.error('No se pudo verificar la sesión pública:', error);
    return true;
  }

  return new RedirectCommand(homePath);
};
