import { CommonModule } from '@angular/common';
import { Component, OnInit, computed, effect, inject, signal } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { IonContent, IonSpinner, IonIcon, IonSegment, IonSegmentButton, IonLabel, IonInfiniteScroll, IonInfiniteScrollContent } from '@ionic/angular/standalone';
import { ChatFacade } from 'src/app/services/chat/chat-facade';
import { AuthShellComponent } from 'src/app/shared/ui/auth-shell/auth-shell.component';
import { BrandBackHeaderComponent } from 'src/app/shared/ui/brand-back-header/brand-back-header.component';
import { DiningSessionService } from 'src/app/services/dining-session/dining-session-service';
import { SupaAuthService } from 'src/app/services/auth/supa-auth-service';
import { UiFeedbackProcess } from 'src/app/services/ui-feedback-process/ui-feedback-process';
import { ChatRequestsListComponent } from './components/chat-requests-list/chat-requests-list.component';
import { ChatRequestCardView, ChatRequestDB } from 'src/app/shared/types/chat/chatRoomTypes';
import { RequestRealtimeService } from 'src/app/services/chat/request-realtime-service';

@Component({
  selector: 'app-waiter-chat',
  templateUrl: './waiter-chat.page.html',
  styleUrls: ['./waiter-chat.page.scss'],
  standalone: true,
  imports: [
    AuthShellComponent,
    CommonModule,
    ReactiveFormsModule,
    IonContent,
    IonSegment,
    IonSegmentButton,
    IonLabel,
    IonInfiniteScroll,
    IonInfiniteScrollContent,
    BrandBackHeaderComponent,
    ChatRequestsListComponent
  ]
})
export class WaiterChatPage implements OnInit {
  protected readonly chatFacade = inject(ChatFacade);
  protected readonly requestRealtimeService = inject(RequestRealtimeService);

  selectedTab = signal<'solicitudes' | 'chats' | 'cerrados'>('solicitudes');

  mockRequests = signal<ChatRequestCardView[]>([
    {
      id: '1',
      status: 'pending',
      main_message: 'Mock message 1',
      sender_display_name: "Tester 01",
      sender_photo_url:'https://placehold.co/200x200?text=TST',
      table_number: 1,
      created_at: '2026-01-01T00:00:00.000Z'
    },
    {
      id: '2',
      status: 'pending',
      main_message: 'Mock message 2',
      sender_display_name: "Tester 02",
      sender_photo_url:'https://placehold.co/200x200?text=TST2',
      table_number: 2,
      created_at: '2026-01-01T00:00:00.000Z'
    },
    {
      id: '3',
      status: 'pending',
      main_message: 'Mock message 3',
      sender_display_name: "Tester 03",
      sender_photo_url:'https://placehold.co/200x200?text=TST3',
      table_number: 3,
      created_at: '2026-01-01T00:00:00.000Z'
    },
    {
      id: '4',
      status: 'pending',
      main_message: 'Mock message 4',
      sender_display_name: "Tester 04",
      sender_photo_url:'https://placehold.co/200x200?text=TST4',
      table_number: 4,
      created_at: '2026-01-01T00:00:00.000Z'
    },
    {
      id: '5',
      status: 'pending',
      main_message: 'Mock message 5',
      sender_display_name: "Tester 05",
      sender_photo_url:'https://placehold.co/200x200?text=TST5',
      table_number: 5,
      created_at: '2026-01-01T00:00:00.000Z'
    }
  ]);

  chatRequestsCardViews = signal<ChatRequestCardView[]>([]);
  
  filteredRequests = computed(() => {
    const tab = this.selectedTab();
    let status: 'pending' | 'active' | 'closed' = 'pending';

    if (tab === 'solicitudes') status = 'pending';
    if (tab === 'chats') status = 'active';
    if (tab === 'cerrados') status = 'closed';

    return this.chatRequestsCardViews().filter(r => r.status === status);
  });

  constructor() {
    effect(() => {
      const requests = this.requestRealtimeService.chatRequests();
      this.loadCardViews(requests);
    });
  }

  private async loadCardViews(requests: ChatRequestDB[]) {
    try {
      const views = await Promise.all(
        requests.map(req => this.chatFacade.parseRequestToView(req))
      );
      this.chatRequestsCardViews.set(views);
    } catch (error) {
      console.error('Error parsing chat requests:', error);
    }
  }

  async ionViewWillEnter() {
    await this.requestRealtimeService.loadPrevRequests();
    this.requestRealtimeService.connect();
    //this.chatRequests.set(this.requestRealtimeService.chatRequests());
  }

  ngOnInit() {
    
  }

  onTabChange(event: any) {
    this.selectedTab.set(event.detail.value);
  }

  handleRequestAction(event: { id: string, accepted: boolean }) {
    console.log(`Request ${event.id} was ${event.accepted ? 'accepted' : 'rejected'}`);
    
    //this.mockRequests.update(requests => requests.filter(req => req.request.request_id !== event.id));
  }

  onIonInfinite(event: any) {
    setTimeout(() => {
      event.target.complete();
    }, 1000);
  }
}
