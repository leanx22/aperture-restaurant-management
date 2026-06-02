import { Component, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { IonContent, IonIcon, ViewWillEnter } from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { checkmarkCircleOutline, clipboardOutline, gameControllerOutline, lockClosedOutline, readerOutline, receiptOutline } from 'ionicons/icons';

import { BrandBackHeaderComponent } from 'src/app/shared/ui/brand-back-header/brand-back-header.component';
import { ActionTileComponent } from 'src/app/shared/ui/action-tile/action-tile.component';
import { SupaAuthService } from 'src/app/services/auth/supa-auth-service';
import { DiningSessionService } from 'src/app/services/dining-session/dining-session-service';
import { OrderService } from 'src/app/services/order/order-service';
import { SurveyService } from 'src/app/services/survey/survey-service';
import { UiFeedbackProcess } from 'src/app/services/ui-feedback-process/ui-feedback-process';

@Component({
  selector: 'app-client-hub',
  templateUrl: './client-hub.page.html',
  styleUrls: ['./client-hub.page.scss'],
  standalone: true,
  imports: [CommonModule, IonContent, IonIcon, BrandBackHeaderComponent, ActionTileComponent],
})
export class ClientHubPage implements ViewWillEnter {
  private auth = inject(SupaAuthService);
  private diningSessionService = inject(DiningSessionService);
  private orderService = inject(OrderService);
  private surveyService = inject(SurveyService);
  private feedback = inject(UiFeedbackProcess);
  private router = inject(Router);

  protected role = signal<string | null>(null);
  // Solo los clientes registrados pueden jugar. PDF P14: "Desarrollar tres
  // juegos simples que permitan al cliente registrado (anónimo NO)".
  protected canPlay = computed(() => this.role() === 'cliente');
  // P19: encuesta y pedir cuenta se habilitan una vez que el cliente confirmó
  // la recepción (acknowledged). Ambos tiles los ven cliente e invitado por
  // igual; la restricción del invitado a encuestas previas la cubre P20.
  protected orderAcknowledged = signal(false);
  // P20: una encuesta por estadía. Si ya respondió, el tile queda informativo.
  protected surveyAlreadyDone = signal(false);
  // isLoading arranca en true para que el template no renderice la grilla con
  // un valor stale de orderAcknowledged mientras resuelven session/order. El
  // feedback modal global cubre la pantalla durante ese tiempo. Sin esto se
  // ve un flash 2 tiles → 4 tiles + cambio de copy del header.
  protected isLoading = signal(true);

  constructor() {
    addIcons({ checkmarkCircleOutline, clipboardOutline, gameControllerOutline, lockClosedOutline, readerOutline, receiptOutline });
  }

  async ionViewWillEnter() {
    this.isLoading.set(true);
    await this.feedback.openModal();
    try {
      const r = await this.auth.getUserRole();
      this.role.set(r ?? null);
      const { acknowledged, surveyed } = await this.resolveOrderAndSurveyState();
      this.orderAcknowledged.set(acknowledged);
      this.surveyAlreadyDone.set(surveyed);
    } finally {
      await this.feedback.closeModal();
      this.isLoading.set(false);
    }
  }

  private async resolveOrderAndSurveyState(): Promise<{ acknowledged: boolean; surveyed: boolean }> {
    const session = await this.auth.getSession();
    const userId = session?.user?.id;
    if (!userId) return { acknowledged: false, surveyed: false };
    const sessionResult = await this.diningSessionService.getActiveSessionForUser(userId);
    const sessionId = sessionResult.success ? sessionResult.data?.id : null;
    if (!sessionId) return { acknowledged: false, surveyed: false };
    const statusResult = await this.orderService.getActiveOrderStatusForSession(sessionId);
    const acknowledged = statusResult.success && statusResult.status === 'acknowledged';
    if (!acknowledged) return { acknowledged: false, surveyed: false };
    const existing = await this.surveyService.getMySurveyForSession(sessionId);
    return { acknowledged: true, surveyed: !!existing };
  }

  protected onPedidoPressed(): void {
    this.router.navigateByUrl('/cliente/pedido');
  }

  protected onJuegosPressed(): void {
    //Los dos tipos de cliente pueden jugar.
    // if (!this.canPlay()) return;
    this.router.navigateByUrl('/cliente/juegos');
  }

  protected onEncuestaPressed(): void {
    if (!this.orderAcknowledged() || this.surveyAlreadyDone()) return;
    this.router.navigateByUrl('/cliente/encuesta');
  }

  protected onCuentaPressed(): void {
    if (!this.orderAcknowledged()) return;
    this.router.navigateByUrl('/cliente/cuenta');
  }
}
