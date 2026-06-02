import { Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IonIcon, IonButton } from '@ionic/angular/standalone';
import { ChatRoomCardView } from 'src/app/shared/types/chat/chatRoomTypes';

@Component({
  selector: 'app-chat-requests-list',
  templateUrl: './chat-requests-list.component.html',
  styleUrls: ['./chat-requests-list.component.scss'],
  standalone: true,
  imports: [CommonModule, IonButton]
})
export class ChatRequestsListComponent {
  @Input() requests: ChatRoomCardView[] = [];
  @Output() action = new EventEmitter<{ id: string, accepted: boolean }>();
  @Output() openChat = new EventEmitter<string>();

  onAccept(id: string) {
    this.action.emit({ id, accepted: true });
  }

  onReject(id: string) {
    this.action.emit({ id, accepted: false });
  }

  onOpen(id: string) {
    this.openChat.emit(id);
  }
}
