import { inject } from '@angular/core';
import { CanActivateFn, RedirectCommand, Router } from '@angular/router';
import { SupaAuthService } from '../services/auth/supa-auth-service';

export const authenticationGuard: CanActivateFn = async (route, state) => {
  const router = inject(Router);
  const supaAuthService = inject(SupaAuthService);  
  const loginPath = router.parseUrl("/login");

  if (!supaAuthService.isConfigured()) {
    return new RedirectCommand(loginPath);
  }
  
  try {
    const session = await supaAuthService.getSession();

    if (session?.user != null) {
      return true;
    }
  } catch (error) {
    console.error('No se pudo verificar la sesión autenticada:', error);
  }

  return new RedirectCommand(loginPath);
};
