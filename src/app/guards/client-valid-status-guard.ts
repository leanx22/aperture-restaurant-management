import { inject } from '@angular/core';
import { CanActivateFn, RedirectCommand, Router } from '@angular/router';
import { SupaAuthService } from '../services/auth/supa-auth-service';
import { SUPABASE_CLIENT } from '../tokens/supabase/supabase.token';
import { UiModalConfirm } from '../services/ui-feedback-process/ui-modal-confirm';


export const clientValidStatusGuard: CanActivateFn = async (route, state) => {
  const uiModalService = inject(UiModalConfirm);
  const supaAuthService = inject(SupaAuthService);  
  const supabase = inject(SUPABASE_CLIENT);

  try {
    const session = await supaAuthService.getSession();
    const user = session?.user;
    const role = await supaAuthService.getUserRole();

    if(role === 'cliente'){
      if (user) {
        const { data: profile } = await supabase
          .from('users') // Tu tabla en el esquema public
          .select('status')
          .eq('id', user.id)
          .single();
  
        if(profile?.status === 'pending'){
          uiModalService.openModalStatusClientMessage('pending');
          return false;          
        }

        if(profile?.status === 'banned'){
          uiModalService.openModalStatusClientMessage('banned');
          return false;          
        }
        
      }

      return true;
    }



  } catch (error) {
    console.log(error);
    
  }




  

  return true;
};