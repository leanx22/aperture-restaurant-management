import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IonContent, IonIcon } from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { constructOutline } from 'ionicons/icons';

import { BrandBackHeaderComponent } from 'src/app/shared/ui/brand-back-header/brand-back-header.component';

// Stub de la sección Encuesta (PDF P20). Habilitado para cliente/invitado
// desde /cliente/hub cuando el pedido está en estado 'acknowledged'.
// Reemplazar cuando se construya la encuesta con variedad de controles.
@Component({
  selector: 'app-client-survey',
  templateUrl: './client-survey.page.html',
  styleUrls: ['./client-survey.page.scss'],
  standalone: true,
  imports: [CommonModule, IonContent, IonIcon, BrandBackHeaderComponent],
})
export class ClientSurveyPage {
  constructor() {
    addIcons({ constructOutline });
  }
}
