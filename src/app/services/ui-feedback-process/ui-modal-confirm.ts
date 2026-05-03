import { Injectable } from '@angular/core';
import { ModalController } from '@ionic/angular/standalone';
import { ModalMessageComponent } from 'src/app/components/modal-message/modal-message.component';

@Injectable({
  providedIn: 'root',
})
export class UiModalConfirm {
constructor(
    private modalCtrl: ModalController,
  ) {}

    async openModalStatusClientMessage(status : string) {
        const modal = await this.modalCtrl.create({
          component: ModalMessageComponent,
          // cssClass: 'loading-modal-overlay',
          componentProps: {
            status: status,
          },
          backdropDismiss: false,
          showBackdrop: true,
          animated: false,
        });
  
        await modal.present();
        return modal;
      }
  
    async closeModal() {
        await this.modalCtrl.dismiss();
      }
  
}