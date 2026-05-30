import { Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { IonContent } from '@ionic/angular/standalone';

import { BrandBackHeaderComponent } from 'src/app/shared/ui/brand-back-header/brand-back-header.component';
import { ActionTileComponent } from 'src/app/shared/ui/action-tile/action-tile.component';

@Component({
  selector: 'app-public-surveys',
  templateUrl: './public-surveys.page.html',
  styleUrls: ['./public-surveys.page.scss'],
  standalone: true,
  imports: [IonContent, BrandBackHeaderComponent, ActionTileComponent],
})
export class PublicSurveysPage {
  private router = inject(Router);

  protected onRecomendacionesPressed(): void {
    this.router.navigateByUrl('/encuestas-previas/recomendaciones');
  }

  protected onDestacadosPressed(): void {
    this.router.navigateByUrl('/encuestas-previas/destacados');
  }

  protected onEvolucionPressed(): void {
    this.router.navigateByUrl('/encuestas-previas/evolucion');
  }
}
