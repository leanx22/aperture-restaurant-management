import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IonContent } from '@ionic/angular/standalone';
import { SupaAuthService } from '../services/auth/supa-auth-service';
import { Router } from '@angular/router';
import { SecondaryButtonComponent } from '../shared/ui/secondary-button/secondary-button.component';
import { ActionTileComponent } from '../shared/ui/action-tile/action-tile.component';

type HomeAction = {
  title: string;
  icon: string;
};

@Component({
  selector: 'app-home',
  templateUrl: 'home.page.html',
  styleUrls: ['home.page.scss'],
  imports: [CommonModule, IonContent, SecondaryButtonComponent, ActionTileComponent],
})
export class HomePage implements OnInit {
  private supaAuthService = inject(SupaAuthService);
  private router = inject(Router);

  protected readonly visibleActions: HomeAction[] = [
    { title: 'Ver menu', icon: 'menu-outline' },
    { title: 'Escanear QR', icon: 'qr-code-outline' },
    { title: 'Mis juegos', icon: 'game-controller-outline' },
    { title: 'Pedir cuenta', icon: 'receipt-outline' },
  ];

  userDisplayName = 'Usuario';

  constructor() {}

  async ngOnInit(){
    try{
      const userSession= await this.supaAuthService.getSession();
      if(userSession && userSession.user.email){
        this.userDisplayName = userSession.user.email.split('@')[0];
      }
    }catch(error){
      console.error('Hubo un error al obtener la data de sesión: ', error);
    }
  }

  async logOut(){
    try {
      await this.supaAuthService.logOut();
      this.router.navigate(["/login"]);
    } catch (error) {
      console.error('No se pudo cerrar sesion:', error);
    }
  }

  get actionGridClass(): string {
    const totalActions = this.visibleActions.length;

    if (totalActions <= 1) {
      return 'home-actions-grid--single';
    }

    if (totalActions === 2) {
      return 'home-actions-grid--double';
    }

    if (totalActions === 3) {
      return 'home-actions-grid--triple';
    }

    return 'home-actions-grid--quad';
  }

  onActionPress(action: HomeAction): void {
    console.info(`Accion de prueba: ${action.title}`);
  }
}
