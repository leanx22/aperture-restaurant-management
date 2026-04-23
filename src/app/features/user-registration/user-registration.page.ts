import { Component, effect, inject } from '@angular/core';
import { CommonModule } from '@angular/common';

import { IonContent, IonInputPasswordToggle, IonIcon, IonImg, IonText } from '@ionic/angular/standalone';
import { IonItem, IonInput, IonButton, IonGrid, IonRow, IonCol } from '@ionic/angular/standalone';

import {FormGroup, FormControl, ReactiveFormsModule, Validators, AbstractControl} from '@angular/forms';

import { CameraService } from 'src/app/services/camera-utils/camera-service';
import { QRManager } from 'src/app/services/qr-manager/qrmanager';
import { SupaAuthService } from 'src/app/services/auth/supa-auth-service';
import { UiFeedbackProcess } from 'src/app/services/ui-feedback-process/ui-feedback-process';
import { SupaStorageService } from 'src/app/services/supabase/storage/supa-storage-service';
import { UserRegister, UserFormData } from 'src/app/services/supabase/user-register/user-register';
import { Router } from '@angular/router';

@Component({
  selector: 'app-user-registration',
  templateUrl: './user-registration.page.html',
  styleUrls: ['./user-registration.page.scss'],
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    CommonModule,
    IonCol,
    IonButton,
    IonInput,
    IonItem,
    IonInputPasswordToggle,
    IonRow,
    IonIcon,
    IonImg,
    IonGrid,
    IonText,
    IonContent
]
})
export class UserRegistrationPage{
  previewUrl: string | null = null; 
  private cameraService = inject(CameraService);
  private QRManagerService = inject(QRManager);
  private supaAuthService = inject(SupaAuthService);  
  private reportService = inject(UiFeedbackProcess);
  private SupaStorageService = inject(SupaStorageService);  
  private userRegisterService = inject(UserRegister);  
  private router = inject(Router);
  formTypeUseCase = "";
  isAutoRegisterClient = false;

  constructor() {
    effect(async () => {
      const session = await this.supaAuthService.getSession();
      const cuilControl = this.profileForm.get('cuil');
      const user = session?.user;
      
      if (!user) {
        this.formTypeUseCase = "cliente"
        this.isAutoRegisterClient = true;
        cuilControl?.disable();
      }else{
        const role = user.user_metadata?.['role'] || null;
          if(role === "supervisor" || role === "dueño"){
            cuilControl?.enable();
            this.formTypeUseCase = "cocinero"
          }
          if(role === "metre"){
            cuilControl?.disable();
            this.formTypeUseCase = "cliente"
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
//     Enviar registro
// ==============================

async onSubmit() {
  if (this.profileForm.invalid) {
    this.profileForm.markAllAsTouched();
    return;
  }

  const raw = this.profileForm.getRawValue();
  // Variable para rastrear el path de la foto y borrarla si algo falla
  let uploadedFilePath: string | null = null;

  try {
    await this.reportService.openModal();
    let photoUrl = '';

      if (raw.photo) { 
      const fileName = `${raw.email}`;
      
      const uploadResponse = await this.SupaStorageService.uploadImage('profile-photos', raw.photo, fileName);
      
      photoUrl = uploadResponse.publicUrl;
      uploadedFilePath = uploadResponse.path; // Guardamos el path para el catch
      }

    // 2. Preparar el payload
    const payload: UserFormData = {
      firstName: raw.firstName?.trim() || '',
      lastName: raw.lastName?.trim() || '',
      email: raw.email?.trim() || '',
      dni: Number(raw.dni),
      cuil: raw.cuil ? Number(raw.cuil) : undefined,
      password: raw.password || '',
      photo: uploadedFilePath, 
      role: this.formTypeUseCase || 'cliente' 
    };

    await this.userRegisterService.signUp(payload);

    this.profileForm.reset();
    this.previewUrl = null;
    this.reportService.notifySucess("Usuario creado correctamente");

    if(this.isAutoRegisterClient){
      setTimeout(() => {
        this.router.navigate(['/login']);
      }, 5000);
    }

  } catch (error: any) {
    // --- LÓGICA DE LIMPIEZA (ROLLBACK) ---
    if (uploadedFilePath) {
      try {
        await this.SupaStorageService.deleteImages([uploadedFilePath], 'profile-photos');
        console.log('Foto huérfana eliminada correctamente debido a error en registro.');
      } catch (deleteError) {
        console.error('No se pudo eliminar la foto huérfana:', deleteError);
      }
    }
    this.reportService.notifyError(error.message || 'Error desconocido');
  } 
}

  private toNumber(value: any): number | null {
    if (!value) return null;
    const num = Number(value);
    return isNaN(num) ? null : num;
  }


// ==============================
//     Manejo del formulario
//     ==============================
  profileForm = new FormGroup({
    photo: new FormControl<Blob | null>(null, [
      Validators.required]),
    firstName: new FormControl('', [
      Validators.required, 
      Validators.minLength(2), 
      this.noWhitespaceValidator]),
    lastName: new FormControl('', [
      Validators.required, 
      Validators.minLength(2), 
      this.noWhitespaceValidator]),
    dni: new FormControl('', [
      Validators.required, 
      Validators.pattern('^[0-9]+$'), 
      Validators.minLength(8), 
      Validators.maxLength(30)]),
    cuil: new FormControl('', [
      Validators.required, 
      Validators.pattern('^[0-9]+$'), 
      Validators.minLength(8), 
      Validators.maxLength(30)]),
    email: new FormControl('', [
      Validators.required, 
      Validators.email,  
      this.noWhitespaceValidator]),
    password: new FormControl('', [
      Validators.required, 
      Validators.minLength(6), 
      this.noWhitespaceValidator]),
  });


  getFieldError(fieldName: string): string {
    const field = this.profileForm.get(fieldName);

    if (!this.profileForm.get("photo")?.value && fieldName === "photo") {
      return "Debes agregar una foto de perfil";
    }

    if (field?.hasError('required') && field?.touched) return 'Este campo es requerido';
    
    if (field?.hasError('whitespace') && field?.touched) return 'Este campo no puede estar vacío';
    
    if (field?.hasError('minlength') && field?.touched) {
      return `Mínimo ${field.errors?.['minlength'].requiredLength} caracteres`;
    }

    if (field?.hasError('pattern') && field?.touched) {
      return 'Este campo solo debe contener números';
    }

    if (field?.hasError('email') && field?.touched) {
      return 'El correo electrónico no es válido';
    }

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
//     Funciones de la camara
//     ==============================

  async takePicture() {
    const result = await this.cameraService.takePicture();
    
    if (result) {
      this.previewUrl = URL.createObjectURL(result.blob);
      this.profileForm.patchValue({ 
        photo: result.blob as any
      });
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
