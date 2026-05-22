import { Component, inject, NgZone, OnDestroy, OnInit } from '@angular/core';
import { Capacitor, PluginListenerHandle } from '@capacitor/core';
import { Keyboard } from '@capacitor/keyboard';
import { CommonModule } from '@angular/common';
import { IonContent, IonFab, IonFabButton, IonIcon, ViewWillEnter } from '@ionic/angular/standalone';
import { SupaAuthService } from 'src/app/services/auth/supa-auth-service';
import { UiFeedbackProcess } from 'src/app/services/ui-feedback-process/ui-feedback-process';
import { Router } from '@angular/router';
import { AuthShellComponent } from 'src/app/shared/ui/auth-shell/auth-shell.component';
import { PrimaryButtonComponent } from 'src/app/shared/ui/primary-button/primary-button.component';
import { SecondaryButtonComponent } from 'src/app/shared/ui/secondary-button/secondary-button.component';
import { FormFieldComponent } from 'src/app/shared/ui/form-field/form-field.component';
import { LOGIN_QUICK_PROFILES, QuickProfile } from './login-profiles';
import { addIcons } from 'ionicons';
import { chevronDownOutline, closeOutline, eyeOffOutline, eyeOutline, peopleOutline, personOutline } from 'ionicons/icons';
import { NotificationService } from 'src/app/services/notifications/notification-service';
import { SoundService } from 'src/app/services/sound/sound-service';

@Component({
  selector: 'app-login',
  templateUrl: './login.page.html',
  styleUrls: ['./login.page.scss'],
  standalone: true,
  imports: [
    IonContent,
    IonFab,
    IonFabButton,
    IonIcon,
    CommonModule,
    AuthShellComponent,
    FormFieldComponent,
    PrimaryButtonComponent,
    SecondaryButtonComponent,
  ]
})
export class LoginPage implements OnInit, OnDestroy, ViewWillEnter {
  
  private supabaseService = inject(SupaAuthService);
  private reportService = inject(UiFeedbackProcess);
  private notificationService = inject(NotificationService);
  private soundService = inject(SoundService);
  private router = inject(Router);
  private zone = inject(NgZone);
  private keyboardShowListener?: Promise<PluginListenerHandle>;
  private keyboardHideListener?: Promise<PluginListenerHandle>;

  constructor() {
    addIcons({ eyeOutline, eyeOffOutline, peopleOutline, closeOutline, chevronDownOutline, personOutline });
  }
  
  ionViewWillEnter() {
    this.inputEmail = '';
    this.inputPassword = '';
    this.selectedProfileUsername = '';
    this.passwordVisible = false;
    this.emailTouched = false;
    this.passwordTouched = false;
    this.submitAttempted = false;
    this.authErrorMessage = '';
    this.quickProfilesOpen = false;
  }

  registerRedirect() {
    this.zone.run(() => {
    this.router.navigate(['/client-register']);
  });
  }

  anonymousRedirect() {
    this.zone.run(() => {
      this.router.navigate(['/anon-login']);
    });
  }

  preProfiles: QuickProfile[] = LOGIN_QUICK_PROFILES;

  inputEmail = '';
  inputPassword = '';
  selectedProfileUsername = '';
  passwordVisible = false;
  emailTouched = false;
  passwordTouched = false;
  submitAttempted = false;
  authErrorMessage = '';
  quickProfilesOpen = false;
  isInputFocused = false;
  isNativeKeyboardOpen = false;

  autoFillLogin(profile: QuickProfile) {
    this.inputEmail = profile.email;
    this.inputPassword = profile.pass;
    this.selectedProfileUsername = profile.username;
    this.emailTouched = true;
    this.passwordTouched = true;
    this.authErrorMessage = '';
    this.quickProfilesOpen = false;
  }

  toggleQuickProfiles() {
    this.quickProfilesOpen = !this.quickProfilesOpen;
  }

  closeQuickProfiles() {
    this.quickProfilesOpen = false;
  }

  onFieldFocus() {
    this.isInputFocused = true;
    this.closeQuickProfiles();
  }

  onFieldBlur() {
    setTimeout(() => {
      const activeTagName = document.activeElement?.tagName;
      this.isInputFocused =
        activeTagName === 'INPUT' ||
        activeTagName === 'TEXTAREA' ||
        activeTagName === 'ION-INPUT' ||
        activeTagName === 'ION-TEXTAREA';
    }, 0);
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

  get shouldShowQuickAccess() {
    return !this.isInputFocused && !this.isNativeKeyboardOpen;
  }

  ngOnInit() {
    if (!Capacitor.isNativePlatform()) {
      return;
    }
    
    this.keyboardShowListener = Keyboard.addListener('keyboardDidShow', () => {
      this.zone.run(() => {
        this.isNativeKeyboardOpen = true;
        this.closeQuickProfiles();
      });
    });

    this.keyboardHideListener = Keyboard.addListener('keyboardDidHide', () => {
      this.zone.run(() => {
        this.isNativeKeyboardOpen = false;
      });
    });
  }

  ngOnDestroy() {
    void this.keyboardShowListener?.then((listener) => listener.remove());
    void this.keyboardHideListener?.then((listener) => listener.remove());
  }

  async login() {
    this.submitAttempted = true;
    this.emailTouched = true;
    this.passwordTouched = true;
    this.authErrorMessage = '';

    if (!this.formIsValid) {
      this.reportService.triggerErrorHaptic('medium');
      return;
    }

    await this.reportService.openModal();

    try {
      const { data, error } = await this.supabaseService.login(this.inputEmail, this.inputPassword);

      if (error) {
        console.error('Error de inicio de sesion:', error.message);
        this.authErrorMessage = 'No pudimos iniciar sesión con esos datos.';
        await this.reportService.closeModal();
        this.reportService.triggerErrorHaptic('medium');
        return;
      }

      const user = await this.supabaseService.getUser();

      const role = await this.supabaseService.getUserRole();
      
      if (!user) {
        console.error('No hay un usuario definido!');
        await this.reportService.closeModal();
        return;
      }

      if (!role) {
        console.warn('Usuario sin rol definido');
        await this.reportService.closeModal();
        return;
      }

      console.warn("EL ROL DEL USUARIO ES: "+role);

      const isLoggedOnOneSignal = await this.notificationService.isUserLoggedIn();
      if (isLoggedOnOneSignal) {
        console.log("Se detectó una sesión previa en OneSignal. Deslogueando...");
        this.notificationService.unbindUser();
      }

      this.notificationService.bindUser(user.id, role);
      this.soundService.playStartupSound();

      await this.reportService.closeModal();
      this.router.navigate(["/notification-permission"]);
    } catch (error) {
      console.error('No se pudo iniciar sesion:', error);
      this.authErrorMessage = 'No pudimos iniciar sesión en este momento.';
      await this.reportService.closeModal();
      this.reportService.triggerErrorHaptic('medium');
    }
  }
}
