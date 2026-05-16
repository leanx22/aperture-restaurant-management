import { Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { IonApp, IonRouterOutlet } from '@ionic/angular/standalone';
import { NotificationService } from './services/notifications/notification-service';

const NOTIFICATION_ROUTES: Record<string, string> = {
  waitlist_new: '/metre/lista-espera',
  table_assigned: '/cliente',
};

@Component({
  selector: 'app-root',
  templateUrl: 'app.component.html',
  imports: [IonApp, IonRouterOutlet],
})
export class AppComponent {
  private notificationService = inject(NotificationService);
  private router = inject(Router);

  constructor() {
    this.notificationService.initializeNotifications();

    // Cuando el usuario toca una notificacion, llevamos la app a la pantalla
    // donde tiene sentido reaccionar al evento. La pagina ya montada se entera
    // por su propia suscripcion al stream y refresca; si no esta montada, la
    // navegacion dispara su ionViewWillEnter y la cargara fresca.
    this.notificationService.notificationData$.subscribe(({ kind, source }) => {
      if (source !== 'click') return;
      const target = NOTIFICATION_ROUTES[kind];
      if (target) {
        this.router.navigateByUrl(target);
      }
    });
  }
}
