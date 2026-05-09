import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { IonContent, IonIcon, ViewWillEnter } from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import {
  checkmarkCircleOutline,
  qrCodeOutline,
  restaurantOutline,
  timeOutline,
} from 'ionicons/icons';

import { SupaAuthService } from 'src/app/services/auth/supa-auth-service';
import { QRManager } from 'src/app/services/qr-manager/qrmanager';
import { parseAppQRPayload } from 'src/app/services/qr-manager/QRPayloads';
import { SoundService } from 'src/app/services/sound/sound-service';
import { UiFeedbackProcess } from 'src/app/services/ui-feedback-process/ui-feedback-process';
import { WaitlistService } from 'src/app/services/waitlist/waitlist-service';
import { WaitlistEntry } from 'src/app/services/waitlist/WaitlistTypes';

import { PrimaryButtonComponent } from 'src/app/shared/ui/primary-button/primary-button.component';
import { SecondaryButtonComponent } from 'src/app/shared/ui/secondary-button/secondary-button.component';

@Component({
  selector: 'app-cliente',
  templateUrl: './cliente.page.html',
  styleUrls: ['./cliente.page.scss'],
  standalone: true,
  imports: [
    CommonModule,
    IonContent,
    IonIcon,
    PrimaryButtonComponent,
    SecondaryButtonComponent,
  ],
})
export class ClientePage implements ViewWillEnter {
  private auth = inject(SupaAuthService);
  private waitlist = inject(WaitlistService);
  private qr = inject(QRManager);
  private feedback = inject(UiFeedbackProcess);
  private soundService = inject(SoundService);
  private router = inject(Router);

  protected isLoading = true;
  protected activeEntry: WaitlistEntry | null = null;
  protected hasConfirmedSeating = false;

  constructor() {
    addIcons({ checkmarkCircleOutline, qrCodeOutline, restaurantOutline, timeOutline });
  }

  async ionViewWillEnter() {
    this.hasConfirmedSeating = false;
    await this.loadActiveEntry();
  }

  protected onIngresarPressed(): void {
    this.router.navigateByUrl('/cliente/ingresar');
  }

  protected async onScanTablePressed(): Promise<void> {
    if (!this.activeEntry?.assigned_table_id) return;

    const text = await this.qr.scanQR();
    const payload = parseAppQRPayload(text);

    if (!payload) {
      await this.feedback.notifyError('No pudimos leer el QR. Intentalo de nuevo.');
      return;
    }

    if (payload.type !== 'table') {
      await this.feedback.notifyError('Ese no es un QR de mesa.');
      return;
    }

    if (payload.tableId !== this.activeEntry.assigned_table_id) {
      await this.feedback.notifyError(
        `Esa no es tu mesa. Te asignamos la mesa ${this.activeEntry.assigned_table_id}.`,
      );
      return;
    }

    this.hasConfirmedSeating = true;
    await this.feedback.notifySucess('Estás en tu mesa.');
  }

  protected async onLogoutPressed(): Promise<void> {
    try {
      this.soundService.playShutdownSound();
      await this.feedback.openModal();
      await this.auth.logOut();
      await this.feedback.closeModal();
      this.router.navigate(['/login']);
    } catch (error) {
      console.error('No se pudo cerrar sesion:', error);
      await this.feedback.closeModal();
    }
  }

  private async loadActiveEntry(): Promise<void> {
    this.isLoading = true;

    const session = await this.auth.getSession();
    const user = session?.user;
    if (!user) {
      this.activeEntry = null;
      this.isLoading = false;
      return;
    }

    const params = user.is_anonymous
      ? { guestId: user.id }
      : { clientId: user.id };

    const result = await this.waitlist.getMyActiveEntry(params);
    this.activeEntry = result.data;
    this.isLoading = false;
  }
}
