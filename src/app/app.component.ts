import { Component, inject } from '@angular/core';
import { IonApp, IonRouterOutlet } from '@ionic/angular/standalone';
import { NotificationService } from './services/notifications/notification-service';
@Component({
  selector: 'app-root',
  templateUrl: 'app.component.html',
  imports: [IonApp, IonRouterOutlet],
})
export class AppComponent {
  private notificationService = inject(NotificationService);
  constructor() {
    this.notificationService.initializeNotifications();
    this.notificationService.requestNotificationPermission().then((result)=>{
      console.log("Resultado final de permisos: "+result);
    });
  }
}
