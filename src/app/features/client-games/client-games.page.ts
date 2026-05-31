import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IonContent, IonIcon } from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { constructOutline } from 'ionicons/icons';

import { BrandBackHeaderComponent } from 'src/app/shared/ui/brand-back-header/brand-back-header.component';

// Stub de la sección Juegos (PDF P15). Habilitado para clientes registrados
// desde /cliente/hub; reemplazar cuando se construyan los 3 juegos reales.
@Component({
  selector: 'app-client-games',
  templateUrl: './client-games.page.html',
  styleUrls: ['./client-games.page.scss'],
  standalone: true,
  imports: [CommonModule, IonContent, IonIcon, BrandBackHeaderComponent],
})
export class ClientGamesPage {
  constructor() {
    addIcons({ constructOutline });
  }
}
