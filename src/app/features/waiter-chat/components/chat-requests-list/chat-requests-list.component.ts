import { Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IonIcon, IonButton } from '@ionic/angular/standalone';
import {ChatRequestCardView} from '../../../../shared/types/chat/chatRoomTypes'

@Component({
  selector: 'app-chat-requests-list',
  templateUrl: './chat-requests-list.component.html',
  styleUrls: ['./chat-requests-list.component.scss'],
  standalone: true,
  imports: [CommonModule, IonButton, IonIcon]
})
export class ChatRequestsListComponent {
  @Input() requests: ChatRequestCardView[] = [];
  @Output() action = new EventEmitter<{ id: string, accepted: boolean }>();

  onAccept(id: string) {
    this.action.emit({ id, accepted: true });
  }

  onReject(id: string) {
    this.action.emit({ id, accepted: false });
  }
}
