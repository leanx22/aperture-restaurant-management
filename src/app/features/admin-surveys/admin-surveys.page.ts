import { Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { IonContent } from '@ionic/angular/standalone';

import { BrandBackHeaderComponent } from 'src/app/shared/ui/brand-back-header/brand-back-header.component';
import { ActionTileComponent } from 'src/app/shared/ui/action-tile/action-tile.component';

@Component({
  selector: 'app-admin-surveys',
  templateUrl: './admin-surveys.page.html',
  styleUrls: ['./admin-surveys.page.scss'],
  standalone: true,
  imports: [IonContent, BrandBackHeaderComponent, ActionTileComponent],
})
export class AdminSurveysPage {
  private router = inject(Router);

  protected onRecomendacionesPressed(): void {
    this.router.navigateByUrl('/admin/encuestas/recomendaciones');
  }

  protected onDestacadosPressed(): void {
    this.router.navigateByUrl('/admin/encuestas/destacados');
  }

  protected onEvolucionPressed(): void {
    this.router.navigateByUrl('/admin/encuestas/evolucion');
  }
}
