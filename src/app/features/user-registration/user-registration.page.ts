import { Component, effect, inject, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormGroup, FormControl, ReactiveFormsModule, Validators, AbstractControl } from '@angular/forms';
import { Router } from '@angular/router';

import { IonContent, IonIcon } from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { qrCodeOutline, eyeOutline, eyeOffOutline } from 'ionicons/icons';

import { AuthShellComponent } from 'src/app/shared/ui/auth-shell/auth-shell.component';
import { BrandBackHeaderComponent } from 'src/app/shared/ui/brand-back-header/brand-back-header.component';
import { FormFieldComponent } from 'src/app/shared/ui/form-field/form-field.component';
import { PrimaryButtonComponent } from 'src/app/shared/ui/primary-button/primary-button.component';
import { SecondaryButtonComponent } from 'src/app/shared/ui/secondary-button/secondary-button.component';
import { SinglePhotoUploadComponent } from 'src/app/shared/ui/single-photo-upload/single-photo-upload.component';

import { CameraService } from 'src/app/services/camera-utils/camera-service';
import { QRManager } from 'src/app/services/qr-manager/qrmanager';
import { SupaAuthService } from 'src/app/services/auth/supa-auth-service';
import { UiFeedbackProcess } from 'src/app/services/ui-feedback-process/ui-feedback-process';
import { UserService, UserFormData } from 'src/app/services/supabase/user-management/user-service';

@Component({
  selector: 'app-user-registration',
  templateUrl: './user-registration.page.html',
  styleUrls: ['./user-registration.page.scss'],
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    IonContent,
    IonIcon,
    AuthShellComponent,
    BrandBackHeaderComponent,
    FormFieldComponent,
    PrimaryButtonComponent,
    SecondaryButtonComponent,
    SinglePhotoUploadComponent
  ]
})
export class UserRegistrationPage implements OnDestroy {
  previewUrl: string | null = null;
  formTypeUseCase = '';
  isAutoRegisterClient = false;
  isAuthenticated = false;
  backRoute = '/login';
  formMessage = '';
  formMessageType: 'error' | 'success' | '' = '';
  showPassword = false;

  private cameraService = inject(CameraService);
  private QRManagerService = inject(QRManager);
  private supaAuthService = inject(SupaAuthService);
  private reportService = inject(UiFeedbackProcess);
  private userRegisterService = inject(UserService);
  private router = inject(Router);

  constructor() {
    addIcons({ qrCodeOutline, eyeOutline, eyeOffOutline });

    effect(async () => {
      const session = await this.supaAuthService.getSession();
      const cuilControl = this.profileForm.get('cuil');
      const user = session?.user;

      if (!user) {
        this.formTypeUseCase = 'cliente';
        this.isAutoRegisterClient = true;
        this.isAuthenticated = false;
        cuilControl?.disable();
      } else {
        this.isAuthenticated = true;
        const role = user.user_metadata?.['role'] || null;
        if (role === 'supervisor' || role === 'dueño') {
          cuilControl?.enable();
          this.formTypeUseCase = 'cocinero';
          this.backRoute = '/admin';
        }
        if (role === 'metre') {
          cuilControl?.disable();
          this.formTypeUseCase = 'cliente';
          this.backRoute = '/metre';
        }
      }
    });
  }

  ngOnDestroy() {
    if (this.previewUrl) {
      URL.revokeObjectURL(this.previewUrl);
    }
  }

  // ==============================
  //     Contexto de página
  // ==============================

  get pageEyebrow(): string {
    if (this.formTypeUseCase === 'cocinero') return 'Alta de personal';
    if (this.isAuthenticated) return 'Nuevo cliente';
    return 'Creá tu cuenta';
  }

  get showCuil(): boolean {
    return this.formTypeUseCase === 'cocinero';
  }

  get submitLabel(): string {
    if (this.formTypeUseCase === 'cocinero') return 'Registrar empleado';
    if (this.isAuthenticated) return 'Registrar cliente';
    return 'Registrarme';
  }

  // ==============================
  //     Hint de completitud
  // ==============================

  get completionHint(): string {
    const missing: string[] = [];
    const controls = this.profileForm.controls;

    if (!controls.photo.value) missing.push('foto');
    if (!controls.firstName.value || controls.firstName.value.trim().length < 2) missing.push('nombre');
    if (!controls.lastName.value || controls.lastName.value.trim().length < 2) missing.push('apellido');
    if (!controls.dni.value || controls.dni.value.length < 8) missing.push('DNI');
    if (this.showCuil) {
      const cuil = controls.cuil.value;
      if (!cuil || cuil.length < 8) missing.push('CUIL');
    }
    if (!controls.email.value || controls.email.invalid) missing.push('email');
    if (!controls.password.value || controls.password.value.length < 6) missing.push('contraseña');

    if (missing.length === 0) return '';
    return `Falta: ${missing.join(', ')}.`;
  }

  get canSubmit(): boolean {
    return this.profileForm.valid && !this.isUploading;
  }

  isUploading = false;

  // ==============================
  //     Formulario
  // ==============================

  profileForm = new FormGroup({
    photo: new FormControl<Blob | null>(null, [Validators.required]),
    firstName: new FormControl('', [Validators.required, Validators.minLength(2), this.noWhitespaceValidator]),
    lastName: new FormControl('', [Validators.required, Validators.minLength(2), this.noWhitespaceValidator]),
    dni: new FormControl('', [Validators.required, Validators.pattern('^[0-9]+$'), Validators.minLength(8), Validators.maxLength(30)]),
    cuil: new FormControl('', [Validators.required, Validators.pattern('^[0-9]+$'), Validators.minLength(8), Validators.maxLength(30)]),
    email: new FormControl('', [Validators.required, Validators.email, this.noWhitespaceValidator]),
    password: new FormControl('', [Validators.required, Validators.minLength(6), this.noWhitespaceValidator]),
  });

  updateField(fieldName: 'firstName' | 'lastName' | 'dni' | 'cuil' | 'email' | 'password', value: string): void {
    this.profileForm.controls[fieldName].setValue(value);
    this.profileForm.controls[fieldName].markAsTouched();
    this.clearFormMessage();
  }

  getFieldError(fieldName: string): string {
    const field = this.profileForm.get(fieldName);

    if (!field?.touched || !field.errors) return '';

    if (field.hasError('required')) return 'Este campo es requerido';
    if (field.hasError('whitespace')) return 'Este campo no puede estar vacío';
    if (field.hasError('minlength')) {
      return `Mínimo ${field.errors?.['minlength'].requiredLength} caracteres`;
    }
    if (field.hasError('pattern')) return 'Este campo solo debe contener números';
    if (field.hasError('email')) return 'El correo electrónico no es válido';

    return '';
  }

  noWhitespaceValidator(control: AbstractControl) {
    const value = control.value;
    if (typeof value === 'string' && value.trim().length === 0) {
      return { whitespace: true };
    }
    return null;
  }

  // ==============================
  //     Enviar registro
  // ==============================

  async onSubmit() {
    if (this.profileForm.invalid) {
      this.profileForm.markAllAsTouched();
      this.reportService.triggerErrorHaptic('medium');
      return;
    }

    const raw = this.profileForm.getRawValue();

    try {
      await this.reportService.openModal();
      const payload: UserFormData = {
        firstName: raw.firstName?.trim() || '',
        lastName: raw.lastName?.trim() || '',
        email: raw.email?.trim() || '',
        dni: Number(raw.dni),
        cuil: raw.cuil ? Number(raw.cuil) : undefined,
        password: raw.password || '',
        photo: raw.photo as Blob,
        role: this.formTypeUseCase || 'cliente'
      };

      await this.userRegisterService.signUp(payload, 'profile-photos', payload.email);

      this.profileForm.reset();
      this.previewUrl = null;
      this.reportService.notifySucess('Usuario creado correctamente');

      if (this.isAutoRegisterClient) {
        setTimeout(() => {
          this.router.navigate(['/login']);
        }, 5000);
      }
    } catch (error: any) {
      this.reportService.notifyError(error.message || 'Error desconocido');
    }
  }

  // ==============================
  //     Mensajes del formulario
  // ==============================

  private clearFormMessage(): void {
    this.formMessageType = '';
    this.formMessage = '';
  }

  // ==============================
  //     Cámara y QR
  // ==============================

  async takePicture() {
    const result = await this.cameraService.takePicture();
    if (result) {
      if (this.previewUrl) {
        URL.revokeObjectURL(this.previewUrl);
      }
      this.previewUrl = URL.createObjectURL(result.blob);
      this.profileForm.patchValue({ photo: result.blob as any });
      this.profileForm.controls.photo.markAsTouched();
      this.clearFormMessage();
    }
  }

  async scanQR() {
    const dataDNI = await this.QRManagerService.scanQR();
    if (dataDNI) {
      this.setDataFromDniQR(dataDNI);
    }
  }

  setDataFromDniQR(qrString: string) {
    try {
      const data = qrString.split('@');

      const lastName = data[1] || '';
      const firstName = data[2] || '';
      const dni = (data[4] || '').trim();
      const rawCuil = (data[8] || '').trim();

      let cuil = '';
      if (rawCuil.length >= 3 && dni) {
        const prefix = rawCuil.substring(0, 2);
        const suffix = rawCuil.substring(rawCuil.length - 1);
        cuil = `${prefix}${dni}${suffix}`;
      }

      this.profileForm.patchValue({
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        dni,
        cuil
      });
    } catch (error) {
      console.error('Error QR', error);
    }
  }
}
