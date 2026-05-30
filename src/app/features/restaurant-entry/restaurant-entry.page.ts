import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { IonContent, IonIcon } from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { qrCodeOutline, restaurantOutline, checkmarkCircleOutline } from 'ionicons/icons';

import { SUPABASE_CLIENT } from 'src/app/tokens/supabase/supabase.token';
import { SupaAuthService } from 'src/app/services/auth/supa-auth-service';
import { QRManager } from 'src/app/services/qr-manager/qrmanager';
import { parseAppQRPayload } from 'src/app/services/qr-manager/QRPayloads';
import { UiFeedbackProcess } from 'src/app/services/ui-feedback-process/ui-feedback-process';
import { WaitlistService } from 'src/app/services/waitlist/waitlist-service';
import { NewWaitlistEntryPayload } from 'src/app/services/waitlist/WaitlistTypes';

import { AuthShellComponent } from 'src/app/shared/ui/auth-shell/auth-shell.component';
import { BrandBackHeaderComponent } from 'src/app/shared/ui/brand-back-header/brand-back-header.component';
import { PrimaryButtonComponent } from 'src/app/shared/ui/primary-button/primary-button.component';
import { SecondaryButtonComponent } from 'src/app/shared/ui/secondary-button/secondary-button.component';
import { FormFieldComponent } from 'src/app/shared/ui/form-field/form-field.component';

type EntryState = 'idle' | 'configuring' | 'done';
type SubjectSnapshot = Omit<NewWaitlistEntryPayload, 'party_size'>;

@Component({
  selector: 'app-restaurant-entry',
  templateUrl: './restaurant-entry.page.html',
  styleUrls: ['./restaurant-entry.page.scss'],
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    IonContent,
    IonIcon,
    AuthShellComponent,
    BrandBackHeaderComponent,
    PrimaryButtonComponent,
    SecondaryButtonComponent,
    FormFieldComponent,
  ],
})
export class RestaurantEntryPage implements OnInit {
  private auth = inject(SupaAuthService);
  private qr = inject(QRManager);
  private waitlist = inject(WaitlistService);
  private feedback = inject(UiFeedbackProcess);
  private router = inject(Router);
  private supabase = inject(SUPABASE_CLIENT);

  protected state: EntryState = 'idle';
  protected partySizeControl = new FormControl<string>('', [Validators.required]);

  private subjectSnapshot: SubjectSnapshot | null = null;

  constructor() {
    addIcons({ qrCodeOutline, restaurantOutline, checkmarkCircleOutline });
  }

  ngOnInit(): void {
    // Reseteo defensivo si la pantalla se reusa por navegacion.
    this.state = 'idle';
    this.subjectSnapshot = null;
    this.partySizeControl.reset('');
  }

  protected get partySizeError(): string | null {
    if (!this.partySizeControl.touched) return null;
    if (this.partySizeControl.hasError('required')) return 'Indicá la cantidad de comensales.';
    const value = this.parsedPartySize();
    if (value === null) return 'Ingresá un número válido.';
    if (value < 1) return 'Debe ser al menos 1.';
    if (value > 20) return 'Aceptamos hasta 20 comensales por entrada.';
    return null;
  }

  protected get isSubmitDisabled(): boolean {
    return this.parsedPartySize() === null || !!this.partySizeError;
  }

  protected onPartySizeChange(value: string): void {
    this.partySizeControl.setValue(value);
    this.partySizeControl.markAsTouched();
  }

  protected async onScanPressed(): Promise<void> {
    const text = await this.qr.scanQR();
    const payload = parseAppQRPayload(text);

    if (!payload) {
      await this.feedback.notifyError('No pudimos leer el QR. Intentalo de nuevo.');
      return;
    }

    if (payload.type !== 'restaurant_entry') {
      await this.feedback.notifyError('Ese QR no es el de ingreso al local.');
      return;
    }

    const subject = await this.resolveSubjectSnapshot();
    if (!subject) {
      await this.feedback.notifyError('No pudimos identificarte. Volvé a iniciar sesión.');
      return;
    }

    this.subjectSnapshot = subject;
    this.state = 'configuring';
  }

  protected async onSubmitPressed(): Promise<void> {
    const partySize = this.parsedPartySize();
    if (!this.subjectSnapshot || partySize === null) return;

    await this.feedback.openModal();

    const result = await this.waitlist.addToWaitlist({
      ...this.subjectSnapshot,
      party_size: partySize,
    });

    await this.feedback.closeModal();

    if (!result.success) {
      await this.feedback.notifyError(result.message ?? 'No pudimos sumarte a la lista de espera.');
      return;
    }

    await this.feedback.notifySucess('Estás en la lista de espera.');
    this.state = 'done';
  }

  protected onBackPressed(): void {
    this.router.navigateByUrl('/cliente');
  }

  protected onPreviousSurveysPressed(): void {
    this.router.navigateByUrl('/encuestas-previas');
  }

  private parsedPartySize(): number | null {
    const raw = this.partySizeControl.value;
    if (raw === null || raw === undefined || raw === '') return null;
    const parsed = Number(raw);
    if (!Number.isFinite(parsed) || !Number.isInteger(parsed)) return null;
    return parsed;
  }

  private async resolveSubjectSnapshot(): Promise<SubjectSnapshot | null> {
    const session = await this.auth.getSession();
    const user = session?.user;
    if (!user) return null;

    if (user.is_anonymous) {
      const { data: guest } = await this.supabase
        .from('guests')
        .select('name, image_path')
        .eq('user_id', user.id)
        .single();
      if (!guest) return null;
      return {
        client_id: null,
        guest_id: user.id,
        display_name: guest.name,
        photo_path: guest.image_path ?? null,
      };
    }

    const { data: profile } = await this.supabase
      .from('users')
      .select('first_name, last_name, photo')
      .eq('id', user.id)
      .single();
    if (!profile) return null;

    const fullName = `${profile.first_name ?? ''} ${profile.last_name ?? ''}`.trim();
    return {
      client_id: user.id,
      guest_id: null,
      display_name: fullName || 'Cliente',
      photo_path: profile.photo ?? null,
    };
  }
}
