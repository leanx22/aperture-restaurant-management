import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IonContent, IonIcon, ViewWillEnter } from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { checkmarkCircleOutline, closeCircleOutline, peopleOutline } from 'ionicons/icons';

import { PendingClient } from 'src/app/shared/types/client/ClientTypes';

import { BrandBackHeaderComponent } from 'src/app/shared/ui/brand-back-header/brand-back-header.component';
import { PendingCustomerService } from 'src/app/services/pending-customers/pending-customer-service';
import { UiFeedbackProcess } from 'src/app/services/ui-feedback-process/ui-feedback-process';
import { EmailManagement } from 'src/app/services/supabase/email-management/email-management';
import { PendingCustomerCardComponent } from './components/pending-customer-card/pending-customer-card.component';

const REJECT_MOTIVE = 'Tu solicitud no cumplió con los requisitos necesarios para activar la cuenta. Si querés más información, contactanos.';

@Component({
  selector: 'app-pending-customers',
  templateUrl: './pending-customers.page.html',
  styleUrls: ['./pending-customers.page.scss'],
  standalone: true,
  imports: [
    CommonModule,
    IonContent,
    IonIcon,
    PendingCustomerCardComponent,
    BrandBackHeaderComponent
  ]
})
export class PendingCustomersPage implements ViewWillEnter {
  private pendingService = inject(PendingCustomerService);
  private reportService = inject(UiFeedbackProcess);
  private emailService = inject(EmailManagement);

  pendingClients: PendingClient[] = [];
  isLoading = true;

  approvedCount = 0;
  rejectedCount = 0;
  currentIndex = 0;
  processingId: string | null = null;

  constructor() {
    addIcons({ checkmarkCircleOutline, closeCircleOutline, peopleOutline });
  }

  async ionViewWillEnter() {
    this.approvedCount = 0;
    this.rejectedCount = 0;
    this.currentIndex = 0;
    this.processingId = null;
    await this.loadPendingClients();
  }

  async loadPendingClients() {
    if (this.isLoading) return; // re-entry guard
    this.isLoading = true;
    await this.reportService.openModal();
    try {
      this.pendingClients = await this.pendingService.getPendingClients();
    } catch (error: any) {
      this.reportService.notifyError('No se pudieron cargar los clientes pendientes.');
      console.error('Error cargando clientes pendientes:', error);
    } finally {
      await this.reportService.closeModal();
      this.isLoading = false;
    }
  }

  async onCardApproved(client: PendingClient) {
    if (this.processingId) return;
    this.processingId = client.id;
    try {
      await this.reportService.openModal();
      await this.pendingService.approveClient(client.id);
      this.approvedCount++;
      this.reportService.notifySucess(`${client.lastName}, ${client.firstName} fue aprobado.`);
      await this.sendDecisionEmail(client, 'accept');
      await this.loadPendingClients();
      this.currentIndex = Math.min(this.currentIndex, Math.max(this.pendingClients.length - 1, 0));
    } catch (error: any) {
      this.reportService.notifyError('No se pudo aprobar al cliente.');
      console.error('Error aprobando cliente:', error);
    } finally {
      this.processingId = null;
    }
  }

  async onCardRejected(client: PendingClient) {
    if (this.processingId) return;
    this.processingId = client.id;
    try {
      await this.reportService.openModal();
      await this.pendingService.rejectClient(client.id);
      this.rejectedCount++;
      this.reportService.notifySucess(`${client.lastName}, ${client.firstName} fue rechazado.`);
      await this.sendDecisionEmail(client, 'reject');
      await this.loadPendingClients();
      this.currentIndex = Math.min(this.currentIndex, Math.max(this.pendingClients.length - 1, 0));
    } catch (error: any) {
      this.reportService.notifyError('No se pudo rechazar al cliente.');
      console.error('Error rechazando cliente:', error);
    } finally {
      this.processingId = null;
    }
  }

  private async sendDecisionEmail(client: PendingClient, decision: 'accept' | 'reject'): Promise<void> {
    try {
      const fullName = `${client.firstName} ${client.lastName}`;
      const result = decision === 'accept'
        ? await this.emailService.sendAcceptClientEmail(client.email, 'Cuenta habilitada', fullName)
        : await this.emailService.sendRejectClientEmail(client.email, 'Cuenta rechazada', fullName, REJECT_MOTIVE);
      if (!result.success) {
        console.warn(`Email de ${decision} no enviado:`, result.message);
      }
    } catch (error) {
      console.warn(`Email de ${decision} falló:`, error);
    }
  }

  onScroll(event: Event) {
    const container = event.target as HTMLElement;
    const slideHeight = container.clientHeight;
    if (slideHeight === 0) return;
    this.currentIndex = Math.round(container.scrollTop / slideHeight);
  }
}
