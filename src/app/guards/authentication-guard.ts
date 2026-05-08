import { inject } from '@angular/core';
import { CanActivateFn, RedirectCommand, Router } from '@angular/router';
import { SupaAuthService } from '../services/auth/supa-auth-service';

export const authenticationGuard: CanActivateFn = async (route, state) => {
  const router = inject(Router);
  const supaAuthService = inject(SupaAuthService);  
  
  try {
    const session = await supaAuthService.getSession();
    const user = session?.user;

    if (!user) return new RedirectCommand(router.parseUrl("/login"));
    
    let role;
    if(await supaAuthService.isGuest()){
      role = 'invitado';
    }else{
      role = await supaAuthService.getUserRole();
    }
    
    
    //Obtiene los roles permitidos desde la configuración de la ruta.
    const allowedRoles = route.data?.['roles'] as Array<string>;

    // Si la ruta no exige roles específicos y se está logueado, entonces se permite el ingreso.
    if (!allowedRoles || allowedRoles.length === 0) {
      return true;
    }

    //Si el rol del usuario está incluido en la lista de permitidos
    if (allowedRoles.includes(role)) {
      return true;
    }

    //Si no se tiene el rol necesario
    return new RedirectCommand(router.parseUrl('/login'));
    
  } catch (error) {
    console.error('Error en el Guard de autenticación:', error);
    return new RedirectCommand(router.parseUrl("/login"));
  }
};