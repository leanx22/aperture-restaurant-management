import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IonContent, IonIcon, ViewWillEnter } from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import {
  cameraOutline,
} from 'ionicons/icons';
import { CameraService } from 'src/app/services/camera-utils/camera-service';
import { SupaStorageService } from 'src/app/services/supabase/storage/supa-storage-service';
import { Router } from '@angular/router';
import { UiFeedbackProcess } from 'src/app/services/ui-feedback-process/ui-feedback-process';
import { SupaAuthService } from 'src/app/services/auth/supa-auth-service';
import { AuthShellComponent } from 'src/app/shared/ui/auth-shell/auth-shell.component';
import { BrandBackHeaderComponent } from 'src/app/shared/ui/brand-back-header/brand-back-header.component';
import { FormFieldComponent } from 'src/app/shared/ui/form-field/form-field.component';
import { PrimaryButtonComponent } from 'src/app/shared/ui/primary-button/primary-button.component';


@Component({
  selector: 'app-anonymous-login',
  standalone: true,
  imports: [
    CommonModule,
    IonContent,
    IonIcon,
    AuthShellComponent,
    BrandBackHeaderComponent,
    FormFieldComponent,
    PrimaryButtonComponent,
  ],
  templateUrl: './anon-login.page.html',
  styleUrls: ['./anon-login.page.scss'],
})
export class AnonLoginPage implements ViewWillEnter {
  private cameraService = inject(CameraService);
  private storageService = inject(SupaStorageService);
  private router = inject(Router);
  private feedbackService = inject(UiFeedbackProcess);
  private authService = inject(SupaAuthService);

  userName: string = '';
  selectedImage: string | null = null;
  nameErrorMessage: string | null = null;
  imageErrorMessage: string | null = null;
  imageBlob: Blob|null = null;

  constructor() {
    addIcons({
      cameraOutline,
    });
  }

  onNameChange(value: string) {
    this.userName = value;
    this.nameErrorMessage = null;
  }

  ionViewWillEnter() {
    this.resetForm();
  }
 
  async onPickImage(){
    const cameraResult = await this.cameraService.takePicture();
    if(!cameraResult) return;
    this.selectedImage = URL.createObjectURL(cameraResult.blob);
    this.imageBlob = cameraResult.blob;
  }
 
  async onLogin(){
    if(!this.selectedImage || !this.imageBlob){
      this.imageErrorMessage = "Necesitamos una foto para reconocerte."
      this.feedbackService.triggerErrorHaptic("medium");
      return;
    }

    this.imageErrorMessage = null;

    if(!this.validateName()){
      this.nameErrorMessage = "Mínimo 3 caracteres. Sin espacios ni números."
      this.feedbackService.triggerErrorHaptic("medium");
      return;
    }

    this.nameErrorMessage = null;

    await this.feedbackService.openModal();
    
    let imageUploadResult;
    try{
      imageUploadResult = await this.storageService.uploadImage("guest-profiles", this.imageBlob, this.userName+"_guest_"+Date.now());
    }catch(error){
      this.feedbackService.closeModal();
      this.feedbackService.notifyError("No se pudo guardar la imagen.");
      return;      
    }
    
    const signInResult = await this.authService.signInAsGuest({name:this.userName, image_path:imageUploadResult.path});
    if(!signInResult.session){
      const deleteResult = await this.storageService.deleteImages([imageUploadResult.path], 'guest-profiles');
      if(deleteResult.error){
        console.warn("No se pudo eliminar la imagen huerfana!");
      }
      this.feedbackService.closeModal();
      this.feedbackService.notifyError("No se pudo iniciar la sesión anónima.");
      return;
    }
    
    await this.feedbackService.closeModal();
    await this.feedbackService.notifySucess("Sesión iniciada correctamente.");
    this.router.navigate(['/login']);
  }

  private validateName():boolean{
    const regex = /^(?=.*\p{L})[\p{L} ]{3,}$/u;
    return regex.test(this.userName.trim());
  }

  private resetForm() {
    if (this.selectedImage) {
      URL.revokeObjectURL(this.selectedImage);
    }

    this.userName = '';
    this.selectedImage = null;
    this.imageBlob = null;
    this.nameErrorMessage = null;
    this.imageErrorMessage = null;
  }

}
