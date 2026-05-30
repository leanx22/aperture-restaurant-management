import { Component, Input, OnInit, OnDestroy, Output, EventEmitter, inject, signal, OnChanges, SimpleChanges, ViewChild, ElementRef, computed, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { IonIcon, IonSpinner, IonButton, IonInput } from '@ionic/angular/standalone';
import { ChatRealtimeService } from 'src/app/services/chat/realtime/messages-realtime-service';
import { MessageService } from 'src/app/services/chat/database/message-service';
import { addIcons } from 'ionicons';
import { send, closeOutline, chevronBackOutline } from 'ionicons/icons';
import { UiFeedbackProcess } from 'src/app/services/ui-feedback-process/ui-feedback-process';

@Component({
  selector: 'app-chat-window',
  templateUrl: './chat-window.component.html',
  styleUrls: ['./chat-window.component.scss'],
  standalone: true,
  imports: [CommonModule, FormsModule, IonIcon, IonSpinner, IonButton, IonInput]
})
export class ChatWindowComponent implements OnInit, OnDestroy, OnChanges {
  @Input({ required: true }) roomId!: string;
  @Input({ required: true }) currentUserId!: string;
  @Input({ required: true }) currentUserRole!: 'admin' | 'supervisor' | 'metre' |'mozo' | 'cocinero' | 'cantinero' | 'cliente' | 'invitado';
  @Input() showBackButton: boolean = true;
  
  @Output() closeChat = new EventEmitter<void>();
  @Output() back = new EventEmitter<void>();

  @ViewChild('messagesContainer') messagesContainer!: ElementRef;

  private chatRealtimeService = inject(ChatRealtimeService);
  private messageService = inject(MessageService);
  private feedbackService = inject(UiFeedbackProcess);

  messages = this.chatRealtimeService.chatMessageList;
  newMessage = signal<string>('');
  isLoading = signal<boolean>(true);

  isChatClosed = computed(() => {
    return this.messages().some(m => m.content.startsWith('[[SYSTEM_CHAT_CLOSED:'));
  });

  constructor() {
    addIcons({ send, closeOutline, chevronBackOutline });

    effect(() => {
      const msgs = this.messages();
      if (msgs && msgs.length > 0) {
        setTimeout(() => this.scrollToBottom(), 100);
      }
    });
  }

  getSystemMessageText(content: string): string {
    try {
      const role = content.split(':')[1].replace(']]', '');
      return `El ${role} cerró esta consulta.`;
    } catch {
      return 'Esta consulta fue cerrada.';
    }
  }

  ngOnInit() {}

  async ngOnChanges(changes: SimpleChanges) {
    if (changes['roomId'] && this.roomId) {
      await this.initChat();
    }
  }

  async initChat() {
    this.isLoading.set(true);
    try {
      await this.chatRealtimeService.loadMessages([this.roomId]);
      this.chatRealtimeService.connect([this.roomId]);
      setTimeout(() => this.scrollToBottom(), 100);
    } catch (error: any) {
      this.feedbackService.notifyError('Error cargando los mensajes.');
    } finally {
      this.isLoading.set(false);
    }
  }

  async ngOnDestroy() {
    await this.chatRealtimeService.disconnect();
  }

  async sendMessage() {
    const text = this.newMessage().trim();
    if (!text || this.isChatClosed()) return;

    try {
      this.newMessage.set('');
      await this.messageService.createMessage({
        room_id: this.roomId,
        sender_id: this.currentUserId,
        sender_role: this.currentUserRole,
        content: text
      });
      setTimeout(() => this.scrollToBottom(), 100);
    } catch (error: any) {
      this.feedbackService.notifyError(error.message);
    }
  }

  onCloseChat() {
    this.closeChat.emit();
  }

  onBack() {
    this.back.emit();
  }

  private scrollToBottom() {
    if (this.messagesContainer) {
      try {
        this.messagesContainer.nativeElement.scrollTop = this.messagesContainer.nativeElement.scrollHeight;
      } catch(err) {}
    }
  }
}
