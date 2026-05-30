import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IonContent, IonIcon } from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { constructOutline } from 'ionicons/icons';

import { BrandBackHeaderComponent } from 'src/app/shared/ui/brand-back-header/brand-back-header.component';

// Stub de la sección Cuenta (PDF P21). Habilitado para cliente/invitado
// desde /cliente/hub cuando el pedido está en estado 'acknowledged'.
// Reemplazar cuando se construyan QR de propinas, detalle y pago simulado.
@Component({
  selector: 'app-client-bill',
  templateUrl: './client-bill.page.html',
  styleUrls: ['./client-bill.page.scss'],
  standalone: true,
  imports: [CommonModule, IonContent, IonIcon, BrandBackHeaderComponent],
})
export class ClientBillPage {
  constructor() {
    addIcons({ constructOutline });
  }
}
