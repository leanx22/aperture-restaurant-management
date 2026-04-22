import { Injectable } from '@angular/core';
import { Haptics, NotificationType } from '@capacitor/haptics';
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

  private async closeModal() {
      await this.modalCtrl.dismiss();
    }

  private async toastMessage(message: string, color: 'success' | 'danger' | 'warning' = 'success') {
    const toast = await this.toastCtrl.create({
      message: message,
      duration: 6000,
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

  private async triggerErrorHaptic() {
    await Haptics.notification({
      type: NotificationType.Error
    });
  }

  async notifyError(message: string) {
    // color: 'success' | 'danger' | 'warning' = 'success'
    this.closeModal()
    this.triggerErrorHaptic();
    this.toastMessage(message, "danger");
}  

  async notifySucess(message: string){
    this.closeModal()
    this.toastMessage(message, "success");
  }
}
