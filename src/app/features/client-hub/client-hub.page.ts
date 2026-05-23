import { Component, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { IonContent, IonIcon, ViewWillEnter } from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { gameControllerOutline, lockClosedOutline, readerOutline } from 'ionicons/icons';

import { BrandBackHeaderComponent } from 'src/app/shared/ui/brand-back-header/brand-back-header.component';
import { ActionTileComponent } from 'src/app/shared/ui/action-tile/action-tile.component';
import { SupaAuthService } from 'src/app/services/auth/supa-auth-service';

@Component({
  selector: 'app-client-hub',
  templateUrl: './client-hub.page.html',
  styleUrls: ['./client-hub.page.scss'],
  standalone: true,
  imports: [CommonModule, IonContent, IonIcon, BrandBackHeaderComponent, ActionTileComponent],
})
export class ClientHubPage implements ViewWillEnter {
  private auth = inject(SupaAuthService);
  private router = inject(Router);

  protected role = signal<string | null>(null);
  // Solo los clientes registrados pueden jugar. PDF P14: "Desarrollar tres
  // juegos simples que permitan al cliente registrado (anónimo NO)".
  protected canPlay = computed(() => this.role() === 'cliente');

  constructor() {
    addIcons({ gameControllerOutline, lockClosedOutline, readerOutline });
  }

  async ionViewWillEnter() {
    const r = await this.auth.getUserRole();
    this.role.set(r ?? null);
  }

  protected onPedidoPressed(): void {
    this.router.navigateByUrl('/cliente/pedido');
  }

  protected onJuegosPressed(): void {
    if (!this.canPlay()) return;
    this.router.navigateByUrl('/cliente/juegos');
  }
}
