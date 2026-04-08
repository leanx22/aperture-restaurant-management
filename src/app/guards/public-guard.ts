import { CanActivateFn, RedirectCommand, Router } from '@angular/router';
import { SupaAuthService } from '../services/auth/supa-auth-service';
import { inject } from '@angular/core';

export const publicGuard: CanActivateFn = async (route, state) => {
  const router = inject(Router);
  const supaAuthService = inject(SupaAuthService);  
  const homePath = router.parseUrl("/home");
  
  const session = await supaAuthService.getSession()

  if(session?.user == null){
    return true;
  }

  return new RedirectCommand(homePath);
};
