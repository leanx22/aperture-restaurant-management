import { Injectable } from '@angular/core';
import { Haptics, ImpactStyle } from '@capacitor/haptics';
import { ModalController, ToastController } from '@ionic/angular/standalone';
import { ModalStatusComponent } from 'src/app/components/modal-status/modal-status.component';

@Injectable({
  providedIn: 'root',
})
export class UiFeedbackProcess {
constructor(
    private modalCtrl: ModalController,
    private toastCtrl : ToastController    
  ) {}

  async openModal() {
      const modal = await this.modalCtrl.create({
        component: ModalStatusComponent,
        cssClass: 'custom-modal-fit', 
      });

      // Esto le dice al contenedor (fuera de tu componente) que escuche al contenido
      const modalElement = (modal as any);
      modalElement.style.setProperty('--height', 'auto');
      modalElement.style.setProperty('--width', 'auto');
      modalElement.style.setProperty('--border-radius', '16px');
      

      await modal.present();
      const { data: result } = await modal.onDidDismiss();
      return result;
    }

  async closeModal() {
      await this.modalCtrl.dismiss();
    }

  async toastMessage(message: string, color: 'success' | 'danger' | 'warning' = 'success', timeMs: number) {
    const toast = await this.toastCtrl.create({
      message: message,
      duration: timeMs,
      color: color,
      position: 'top', 
      buttons: [
        {
          text: 'OK',
          role: 'cancel'
        }
      ]
    });

    await toast.present();
  }

  async triggerErrorHaptic(intensity: 'light' | 'medium' | 'heavy' = 'heavy') {

    const map = {
      light: ImpactStyle.Light,
      medium: ImpactStyle.Medium,
      heavy: ImpactStyle.Heavy
    };
    await Haptics.impact({ style: map[intensity] });
  }

  async notifyError(message: string) {
    this.closeModal()
    this.triggerErrorHaptic("medium");
    this.toastMessage(message, "danger", 6000);
}  

  async notifySucess(message: string){
    this.closeModal()
    this.toastMessage(message, "success", 6000);
  }
}
