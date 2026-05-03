import { Component, inject, Input } from '@angular/core';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { ModalController } from '@ionic/angular/standalone';
import { hourglassOutline, closeCircleOutline } from 'ionicons/icons';
import { PrimaryButtonComponent } from 'src/app/shared/ui/primary-button/primary-button.component';

type BlockedStatus = 'pending' | 'banned';

const STATUS_CONFIG: Record<BlockedStatus, { iconSvg: string; title: string; body: string }> = {
  pending: {
    iconSvg: hourglassOutline,
    title: 'Tu cuenta está en revisión',
    body: 'Te enviaremos un correo cuando un encargado apruebe el acceso.',
  },
  banned: {
    iconSvg: closeCircleOutline,
    title: 'Acceso no autorizado',
    body: 'Tu solicitud no fue aprobada. Si necesitás más información, contactanos.',
  },
};

const DATA_URL_PREFIX = /^data:image\/svg\+xml(?:;utf8)?,/;

@Component({
  selector: 'app-modal-message',
  templateUrl: './modal-message.component.html',
  styleUrls: ['./modal-message.component.scss'],
  standalone: true,
  imports: [PrimaryButtonComponent],
})
export class ModalMessageComponent {
  @Input() status: BlockedStatus = 'pending';

  private modalCtrl = inject(ModalController);
  private sanitizer = inject(DomSanitizer);

  get config() {
    return STATUS_CONFIG[this.status];
  }

  get iconHtml(): SafeHtml {
    const raw = decodeURIComponent(this.config.iconSvg.replace(DATA_URL_PREFIX, ''));
    return this.sanitizer.bypassSecurityTrustHtml(raw);
  }

  close() {
    this.modalCtrl.dismiss();
  }
}
