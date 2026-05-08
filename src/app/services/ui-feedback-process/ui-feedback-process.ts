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
        cssClass: 'loading-modal-overlay',
        backdropDismiss: false,
        showBackdrop: true,
        animated: false,
      });

      await modal.present();
      return modal;
    }

  async closeModal() {
      try {
        await this.modalCtrl.dismiss();
      } catch {
        // Puede no haber modal abierto si el feedback se usa sólo como toast.
      }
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
    await this.closeModal();
    await this.triggerErrorHaptic("medium");
    await this.toastMessage(message, "danger", 6000);
  }

  async notifySucess(message: string){
    await this.closeModal();
    await this.toastMessage(message, "success", 6000);
  }
}
