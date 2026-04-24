import { Component, Input, inject } from '@angular/core';
import { Router } from '@angular/router';
import { IonButton, IonIcon } from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { arrowBackOutline } from 'ionicons/icons';

@Component({
  selector: 'app-brand-back-header',
  templateUrl: './brand-back-header.component.html',
  styleUrl: './brand-back-header.component.scss',
  standalone: true,
  imports: [IonButton, IonIcon]
})
export class BrandBackHeaderComponent {
  private router = inject(Router);

  @Input() backRoute = '/home';
  @Input() backAriaLabel = 'Volver';
  @Input() logoSrc = 'assets/images/Aperture_Laboratories.png';
  @Input() logoAlt = 'Aperture Laboratories';

  constructor() {
    addIcons({ arrowBackOutline });
  }

  async goBack(): Promise<void> {
    await this.router.navigateByUrl(this.backRoute);
  }
}
