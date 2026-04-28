import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IonContent, IonButton, IonIcon } from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { notificationsOutline, chevronForward } from 'ionicons/icons';
import { NotificationService } from 'src/app/services/notifications/notification-service';
import { Router } from '@angular/router';
import { SupaAuthService } from 'src/app/services/auth/supa-auth-service';
import { RedirectHelper } from 'src/app/services/redirect/redirect-helper';

@Component({
  selector: 'app-notification-permission',
  templateUrl: './notification-permission.page.html',
  styleUrls: ['./notification-permission.page.scss'],
  standalone: true,
  imports: [CommonModule, IonContent, IonButton, IonIcon],
})
export class NotificationPermissionPage {

  private notificationService = inject(NotificationService);
  private authService = inject(SupaAuthService);
  private redirectHelper = inject(RedirectHelper);
  private router = inject(Router);
  
  constructor() {
    addIcons({ notificationsOutline, chevronForward });
  }

  async onRequestPermission(){
    const result = await this.notificationService.requestNotificationPermission();
    if(result != true){
      this.authService.logOut();
      this.router.navigate(['/login']);
    }
    const role = await this.authService.getUserRole();
    const route = this.redirectHelper.getRouteByRole(role);
    this.router.navigate([route]);
  }
}