import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IonContent, IonIcon } from '@ionic/angular/standalone';
import { SupaAuthService } from 'src/app/services/auth/supa-auth-service';
import { Router } from '@angular/router';
import { AuthShellComponent } from 'src/app/shared/ui/auth-shell/auth-shell.component';
import { PrimaryButtonComponent } from 'src/app/shared/ui/primary-button/primary-button.component';
import { ProfilePickerCardComponent } from 'src/app/shared/ui/profile-picker-card/profile-picker-card.component';
import { TextFieldComponent } from 'src/app/shared/ui/text-field/text-field.component';
import { LOGIN_QUICK_PROFILES, QuickProfile } from './login-profiles';
import { addIcons } from 'ionicons';
import { eyeOffOutline, eyeOutline } from 'ionicons/icons';

@Component({
  selector: 'app-login',
  templateUrl: './login.page.html',
  styleUrls: ['./login.page.scss'],
  standalone: true,
  imports: [
    IonContent,
    IonIcon,
    CommonModule,
    AuthShellComponent,
    ProfilePickerCardComponent,
    TextFieldComponent,
    PrimaryButtonComponent,
  ]
})
export class LoginPage {

  private supabaseService = inject(SupaAuthService);
  private router = inject(Router);

  constructor() {
    addIcons({ eyeOutline, eyeOffOutline });
  }

  preProfiles: QuickProfile[] = LOGIN_QUICK_PROFILES;

  inputEmail = '';
  inputPassword = '';
  selectedProfileUsername = this.preProfiles[1].username;
  passwordVisible = false;
  emailTouched = false;
  passwordTouched = false;
  submitAttempted = false;
  authErrorMessage = '';

  autoFillLogin(profile: QuickProfile) {
    this.inputEmail = profile.email;
    this.inputPassword = profile.pass;
    this.selectedProfileUsername = profile.username;
    this.emailTouched = true;
    this.passwordTouched = true;
    this.authErrorMessage = '';
  }

  togglePasswordVisibility() {
    this.passwordVisible = !this.passwordVisible;
  }

  onEmailChange(value: string) {
    this.inputEmail = value.trim();
    this.emailTouched = true;
    this.authErrorMessage = '';
  }

  onPasswordChange(value: string) {
    this.inputPassword = value;
    this.passwordTouched = true;
    this.authErrorMessage = '';
  }

  get emailError() {
    if (!this.inputEmail) {
      return 'Ingresá tu correo electrónico.';
    }

    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailPattern.test(this.inputEmail)) {
      return 'Ingresá un correo válido.';
    }

    return '';
  }

  get passwordError() {
    if (!this.inputPassword) {
      return 'Ingresá tu clave.';
    }

    if (this.inputPassword.length < 3) {
      return 'La clave debe tener al menos 3 caracteres.';
    }

    return '';
  }

  get shouldShowEmailError() {
    return (this.emailTouched || this.submitAttempted) && !!this.emailError;
  }

  get shouldShowPasswordError() {
    return (this.passwordTouched || this.submitAttempted) && !!this.passwordError;
  }

  get formIsValid() {
    return !this.emailError && !this.passwordError;
  }

  async login() {
    this.submitAttempted = true;
    this.emailTouched = true;
    this.passwordTouched = true;
    this.authErrorMessage = '';

    if (!this.formIsValid) {
      return;
    }

    if (!this.supabaseService.isConfigured()) {
      this.authErrorMessage = 'La autenticación no está configurada en esta versión de la app.';
      return;
    }

    try {
      const { data, error } = await this.supabaseService.login(this.inputEmail, this.inputPassword);

      if (error) {
        console.error('Error de inicio de sesion:', error.message);
        this.authErrorMessage = 'No pudimos iniciar sesión con esos datos.';
        return;
      }

      console.log('LogIn correcto: ', data);
      this.router.navigate(['/home']);
    } catch (error) {
      console.error('No se pudo iniciar sesion:', error);
      this.authErrorMessage = 'No pudimos iniciar sesión en este momento.';
    }
  }

}
