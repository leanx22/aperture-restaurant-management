import { inject } from '@angular/core';
import { CanActivateFn, RedirectCommand, Router } from '@angular/router';
import { NotificationService } from '../services/notifications/notification-service';
import { RedirectHelper } from '../services/redirect/redirect-helper';
import { SupaAuthService } from '../services/auth/supa-auth-service';

export const notificationGuard: CanActivateFn = async (route, state) => {
  const redirectHelper = inject(RedirectHelper);
  const router = inject(Router);
  const authService = inject(SupaAuthService);
  const notificationService = inject(NotificationService);

  const granted = await notificationService.hasPermissions();

  const role = await authService.getUserRole();
  if (granted) return new RedirectCommand(router.parseUrl(redirectHelper.getRouteByRole(role)));

  return true;
};
