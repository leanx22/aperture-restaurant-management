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

type RegistrationMode = 'client' | 'employee';
type EmployeeRole = 'metre' | 'mozo' | 'cocinero' | 'cantinero';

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
    SinglePhotoUploadComponent,
  ],
})
export class UserRegistrationPage implements OnDestroy {
  previewUrl: string | null = null;
  registrationMode: RegistrationMode = 'client';
  isAutoRegisterClient = false;
  isAuthenticated = false;
  backRoute = '/login';
  formMessage = '';
  formMessageType: 'error' | 'success' | '' = '';
  showPassword = false;
  showRepeatPassword = false;
  isUploading = false;
  currentStep: 1 | 2 = 1;

  protected readonly employeeRoleOptions: Array<{ value: EmployeeRole; label: string }> = [
    { value: 'metre', label: 'Metre' },
    { value: 'mozo', label: 'Mozo' },
    { value: 'cocinero', label: 'Cocinero' },
    { value: 'cantinero', label: 'Cantinero' },
  ];

  private cameraService = inject(CameraService);
  private qrManagerService = inject(QRManager);
  private supaAuthService = inject(SupaAuthService);
  private reportService = inject(UiFeedbackProcess);
  private userRegisterService = inject(UserService);
  private router = inject(Router);

  profileForm = new FormGroup({
    photo: new FormControl<Blob | null>(null, [Validators.required]),
    firstName: new FormControl('', [Validators.required, Validators.minLength(2), this.noWhitespaceValidator]),
    lastName: new FormControl('', [Validators.required, Validators.minLength(2), this.noWhitespaceValidator]),
    dni: new FormControl('', [Validators.required, Validators.pattern('^[0-9]+$'), Validators.minLength(8), Validators.maxLength(30)]),
    cuil: new FormControl('', [Validators.required, Validators.pattern('^[0-9]+$'), Validators.minLength(8), Validators.maxLength(30)]),
    email: new FormControl('', [Validators.required, Validators.email, this.noWhitespaceValidator]),
    password: new FormControl('', [Validators.required, Validators.minLength(6), this.noWhitespaceValidator]),
    repeatPassword: new FormControl('', [Validators.required, this.noWhitespaceValidator]),
    employeeRole: new FormControl<EmployeeRole | null>(null, [Validators.required]),
  });

  constructor() {
    addIcons({ qrCodeOutline, eyeOutline, eyeOffOutline });

    effect(async () => {
      const session = await this.supaAuthService.getSession();
      const user = session?.user;
      const role = user ? await this.supaAuthService.getUserRole() : null;

      if (!user) {
        this.isAuthenticated = false;
        this.isAutoRegisterClient = true;
        this.registrationMode = 'client';
        this.backRoute = '/login';
        this.currentStep = 1;
        this.applyRegistrationMode('client');
        return;
      }

      this.isAuthenticated = true;
      this.isAutoRegisterClient = false;

      if (role === 'admin' || role === 'supervisor') {
        this.registrationMode = 'employee';
        this.backRoute = '/admin';
        this.currentStep = 1;
        this.applyRegistrationMode('employee');
        return;
      }

      if (role === 'metre') {
        this.registrationMode = 'client';
        this.backRoute = '/metre';
        this.currentStep = 1;
        this.applyRegistrationMode('client');
      }
    });
  }

  ngOnDestroy() {
    if (this.previewUrl) {
      URL.revokeObjectURL(this.previewUrl);
    }
  }

  get isEmployeeRegistration(): boolean {
    return this.registrationMode === 'employee';
  }

  get isStepOneActive(): boolean {
    return !this.isEmployeeRegistration || this.currentStep === 1;
  }

  get shouldShowEmployeeStepper(): boolean {
    return this.isEmployeeRegistration;
  }

  get pageEyebrow(): string {
    if (this.isEmployeeRegistration) return 'Alta de personal';
    if (this.isAuthenticated) return 'Nuevo cliente';
    return 'Creá tu cuenta';
  }

  get pageTitle(): string {
    if (!this.isEmployeeRegistration) return '';
    return this.currentStep === 1 ? 'Datos personales' : 'Acceso y perfil';
  }

  get showCuil(): boolean {
    return this.isEmployeeRegistration;
  }

  get submitLabel(): string {
    if (this.isEmployeeRegistration) {
      return this.currentStep === 1 ? 'Continuar' : 'Registrar';
    }

    if (this.isAuthenticated) return 'Registrar cliente';
    return 'Registrarme';
  }

  get passwordsDoNotMatch(): boolean {
    if (!this.isEmployeeRegistration) return false;
    const password = this.profileForm.controls.password.value ?? '';
    const repeatPassword = this.profileForm.controls.repeatPassword.value ?? '';
    return repeatPassword.length > 0 && password !== repeatPassword;
  }

  get selectedEmployeeRole(): EmployeeRole | null {
    return this.profileForm.controls.employeeRole.value;
  }

  get canSubmit(): boolean {
    if (this.isUploading) return false;
    if (!this.isEmployeeRegistration) return this.isClientFormValid;
    return this.currentStep === 1 ? this.isStepOneValid : this.isStepTwoValid;
  }

  get canGoBackStep(): boolean {
    return this.isEmployeeRegistration && this.currentStep === 2 && !this.isUploading;
  }

  updateField(
    fieldName: 'firstName' | 'lastName' | 'dni' | 'cuil' | 'email' | 'password' | 'repeatPassword',
    value: string,
  ): void {
    this.profileForm.controls[fieldName].setValue(value);
    this.profileForm.controls[fieldName].markAsTouched();
    this.clearFormMessage();
  }

  selectEmployeeRole(role: EmployeeRole): void {
    if (!this.isEmployeeRegistration) return;
    this.profileForm.controls.employeeRole.setValue(role);
    this.profileForm.controls.employeeRole.markAsTouched();
    this.clearFormMessage();
  }

  getRoleLabel(role: EmployeeRole | null): string {
    return this.employeeRoleOptions.find((option) => option.value === role)?.label ?? '';
  }

  goToPreviousStep(): void {
    if (!this.canGoBackStep) return;
    this.currentStep = 1;
    this.clearFormMessage();
  }

  continueToCredentialsStep(): void {
    this.markStepControlsTouched(1);

    if (!this.isStepOneValid) {
      this.reportService.triggerErrorHaptic('medium');
      return;
    }

    this.currentStep = 2;
    this.clearFormMessage();
  }

  getFieldError(fieldName: string): string {
    const field = this.profileForm.get(fieldName);

    if (fieldName === 'repeatPassword') {
      if (!field?.touched) return '';
      if (field.hasError('required')) return 'Repetí la contraseña';
      if (this.passwordsDoNotMatch) return 'Las contraseñas no coinciden';
      return '';
    }

    if (fieldName === 'employeeRole') {
      if (!field?.touched || !field.hasError('required')) return '';
      return 'Seleccioná un perfil';
    }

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

  async onSubmit() {
    if (this.isEmployeeRegistration && this.currentStep === 1) {
      this.continueToCredentialsStep();
      return;
    }

    if (!this.canSubmit) {
      this.markStepControlsTouched(this.isEmployeeRegistration ? 2 : 1);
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
        role: this.isEmployeeRegistration ? (raw.employeeRole as EmployeeRole) : 'cliente',
      };

      await this.userRegisterService.signUp(payload, 'profile-photos', payload.email);

      this.profileForm.reset();
      this.profileForm.patchValue({ employeeRole: null, repeatPassword: '' });
      this.currentStep = 1;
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

  private clearFormMessage(): void {
    this.formMessageType = '';
    this.formMessage = '';
  }

  async takePicture() {
    const result = await this.cameraService.takePicture();
    if (result) {
      if (this.previewUrl) {
        URL.revokeObjectURL(this.previewUrl);
      }
      this.previewUrl = URL.createObjectURL(result.blob);
      this.profileForm.patchValue({ photo: result.blob as Blob });
      this.profileForm.controls.photo.markAsTouched();
      this.clearFormMessage();
    }
  }

  async scanQR() {
    const dataDni = await this.qrManagerService.scanQR();
    if (dataDni) {
      this.setDataFromDniQR(dataDni);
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
        cuil,
      });
    } catch (error) {
      console.error('Error QR', error);
    }
  }

  private applyRegistrationMode(mode: RegistrationMode): void {
    const cuilControl = this.profileForm.controls.cuil;
    const repeatPasswordControl = this.profileForm.controls.repeatPassword;
    const employeeRoleControl = this.profileForm.controls.employeeRole;

    if (mode === 'employee') {
      cuilControl.enable({ emitEvent: false });
      repeatPasswordControl.enable({ emitEvent: false });
      employeeRoleControl.enable({ emitEvent: false });
      return;
    }

    cuilControl.disable({ emitEvent: false });
    repeatPasswordControl.disable({ emitEvent: false });
    employeeRoleControl.disable({ emitEvent: false });
    this.profileForm.patchValue({ cuil: '', repeatPassword: '', employeeRole: null }, { emitEvent: false });
  }

  private getStepOneControls(): Array<AbstractControl> {
    return [
      this.profileForm.controls.photo,
      this.profileForm.controls.firstName,
      this.profileForm.controls.lastName,
      this.profileForm.controls.dni,
      ...(this.isEmployeeRegistration ? [this.profileForm.controls.cuil] : []),
    ];
  }

  private getStepTwoControls(): Array<AbstractControl> {
    return this.isEmployeeRegistration
      ? [
        this.profileForm.controls.email,
        this.profileForm.controls.password,
        this.profileForm.controls.repeatPassword,
        this.profileForm.controls.employeeRole,
      ]
      : [this.profileForm.controls.email, this.profileForm.controls.password];
  }

  private get isStepOneValid(): boolean {
    return this.getStepOneControls().every((control) => this.isControlSatisfied(control));
  }

  private get isStepTwoValid(): boolean {
    return this.getStepTwoControls().every((control) => this.isControlSatisfied(control)) && !this.passwordsDoNotMatch;
  }

  private get isClientFormValid(): boolean {
    return [...this.getStepOneControls(), ...this.getStepTwoControls()].every((control) => this.isControlSatisfied(control));
  }

  private markStepControlsTouched(step: 1 | 2): void {
    const controls = step === 1 ? this.getStepOneControls() : this.getStepTwoControls();
    controls.forEach((control) => control.markAsTouched());
  }

  private isControlSatisfied(control: AbstractControl): boolean {
    return control.disabled || control.valid;
  }
}
