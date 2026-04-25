import { inject } from '@angular/core';
import { CanActivateFn, RedirectCommand, Router } from '@angular/router';
import { SupaAuthService } from '../services/auth/supa-auth-service';

export const authenticationGuard: CanActivateFn = async (route, state) => {
  const router = inject(Router);
  const supaAuthService = inject(SupaAuthService);  
  
  try {
    const session = await supaAuthService.getSession();
    const user = session?.user;

    // 1. Si no hay sesión, al login
    if (!user) {
      return new RedirectCommand(router.parseUrl("/login"));
    }

    const role = user.user_metadata?.['role'] || null;
    
    // 2. Obtener los roles permitidos desde la configuración de la ruta
    const allowedRoles = route.data?.['roles'] as Array<string>;

    // 3. Lógica de validación
    // Si la ruta no exige roles específicos, permitimos el paso (solo requiere estar logueado)
    if (!allowedRoles || allowedRoles.length === 0) {
      return true;
    }

    // Si el rol del usuario está incluido en la lista de permitidos
    if (allowedRoles.includes(role)) {
      return true;
    }

    // 4. Si el rol no está autorizado, redirigimos a una ruta por defecto o al login
    return new RedirectCommand(router.parseUrl('/login'));

  } catch (error) {
    console.error('Error en el Guard de autenticación:', error);
    return new RedirectCommand(router.parseUrl("/login"));
  }
};