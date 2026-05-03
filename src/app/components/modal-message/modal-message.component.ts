import { Component, inject, Input, OnInit } from '@angular/core';
import { UiModalConfirm } from 'src/app/services/ui-feedback-process/ui-modal-confirm';

@Component({
  selector: 'app-modal-message',
  templateUrl: './modal-message.component.html',
  styleUrls: ['./modal-message.component.scss'],
})
export class ModalMessageComponent  implements OnInit {
  private uiModalService = inject(UiModalConfirm);
  @Input() status: string = '';
  
  closeModal() {
    this.uiModalService.closeModal();
  }

  constructor() { }

  ngOnInit() {}

}
