
import { Component, inject, Input, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IonContent } from '@ionic/angular/standalone';
import { Router } from '@angular/router';
import { SecondaryButtonComponent } from 'src/app/shared/ui/secondary-button/secondary-button.component';
import { ActionTileComponent } from 'src/app/shared/ui/action-tile/action-tile.component';
import { SupaAuthService } from 'src/app/services/auth/supa-auth-service';

export type HomeAction = {
  title: string;
  icon: string;
  urlRedirect: string;
};

@Component({
  selector: 'app-actions-grid',
  templateUrl: './actions-grid.component.html',
  styleUrls: ['./actions-grid.component.scss'],
  standalone: true,
  imports: [CommonModule, IonContent, SecondaryButtonComponent, ActionTileComponent],
})

export class ActionsGridComponent{
  private supaAuthService = inject(SupaAuthService);
  private router = inject(Router);

  @Input() visibleActions: HomeAction[] = [];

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

  onActionPress(urlSegment: string): void {

    this.router.navigate([urlSegment]);
  }
}
