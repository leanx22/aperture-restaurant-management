import { CommonModule } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { IonContent, IonSpinner, IonIcon } from '@ionic/angular/standalone';
import { AuthShellComponent } from 'src/app/shared/ui/auth-shell/auth-shell.component';
import { BrandBackHeaderComponent } from 'src/app/shared/ui/brand-back-header/brand-back-header.component';
import { ConsultasComponent } from "./consultas/consultas.component";
import { ChatWindowComponent } from 'src/app/components/chat-window/chat-window.component';
import { DiningSessionService } from 'src/app/services/dining-session/dining-session-service';
import { SupaAuthService } from 'src/app/services/auth/supa-auth-service';
import { UiFeedbackProcess } from 'src/app/services/ui-feedback-process/ui-feedback-process';
import { Session } from '@supabase/supabase-js';
import { ChatRoomService } from 'src/app/services/chat/database/chatroom-service';
import { MessageService } from 'src/app/services/chat/database/message-service';

@Component({
  selector: 'app-client-chat',
  templateUrl: './client-chat.page.html',
  styleUrls: ['./client-chat.page.scss'],
  standalone:true,
  imports: [
    AuthShellComponent,
    CommonModule,
    ReactiveFormsModule,
    IonContent,
    IonIcon,
    BrandBackHeaderComponent,
    ConsultasComponent,
    ChatWindowComponent
  ]
})
export class ClientChatPage implements OnInit {
  private feedbackService = inject(UiFeedbackProcess);
  private chatRoomService = inject(ChatRoomService);
  private messageService = inject(MessageService);
  private authService = inject(SupaAuthService);
  private diningSessionService = inject(DiningSessionService);

  current_session: Session | null = null;
  currentUserRole: any = null;
  currentUserChatroomStatus = signal<'active' | 'pending' | 'closed' | null>(null);
  currentRoomId = signal<string | null>(null);

  ngOnInit() {}

  async ionViewWillEnter(){
    this.feedbackService.openModal();
    try {
      this.current_session = await this.authService.getSession();
      if(!this.current_session) throw new Error("No se puede acceder a las consultas sin una sesión activa.");   
      this.currentUserRole = await this.authService.getUserRole();
      await this.updateStatus(this.current_session.user.id, this.current_session.user.is_anonymous ? true:false);
    } catch(error: any) {
      this.feedbackService.notifyError(error.message);
    } finally {
      this.feedbackService.closeModal();
    }
  }

  async updateStatus(user_id: string, is_guest: boolean){    
    const room = await this.chatRoomService.getActiveOrPendingRoom(user_id, is_guest);
    this.currentUserChatroomStatus.set(room?.status ?? null);
    this.currentRoomId.set(room?.id ?? null);
  }

  async onNewRequest(message: string){
    if(!this.current_session) throw new Error("Se necesita una sesión activa para crear una consulta.");
    const user = this.current_session.user;
    if(!user) throw new Error ("No se puede crear una consulta si no hay un usuario activo.");

    this.feedbackService.openModal();
    
    const dining_session = await this.diningSessionService.getClientActiveSession(user.id);
    if(!dining_session) throw new Error("Se necesita una sesión de comida activa para crear una consulta.");

    try{
      const chatRoom = await this.chatRoomService.requestNewChatRoom({
        user_id: user.is_anonymous ? null : user.id,
        guest_id: user.is_anonymous ? user.id : null,
        head_message: message,
        table_id: dining_session.table_id
      })
      if(this.currentUserRole === 'no_role_defined') throw new Error("El usuario no tiene un rol definido.");
      await this.messageService.createMessage({
        content: message,
        sender_id: user.id,
        sender_role: this.currentUserRole,
        room_id: chatRoom.id
      })
      await this.updateStatus(user.id, user.is_anonymous ? true:false);
    }catch(error: any){
      this.feedbackService.notifyError(error.message);
    }finally{
      this.feedbackService.closeModal();
    }
  }

  async closeActiveChat() {
    const roomId = this.currentRoomId();
    if (!roomId || !this.current_session) return;
    this.feedbackService.openModal();
    try {
      const room = await this.chatRoomService.getActiveOrPendingRoom(this.current_session.user.id, this.current_session.user.is_anonymous ? true : false);
      
      if (room && room.status !== 'closed') {
        await this.messageService.createMessage({
          content: `[[SYSTEM_CHAT_CLOSED:${this.currentUserRole}]]`,
          sender_id: this.current_session.user.id,
          sender_role: this.currentUserRole,
          room_id: roomId
        });
        await this.chatRoomService.updateRequestStatus(roomId, 'closed');
      }

      await this.updateStatus(this.current_session.user.id, this.current_session.user.is_anonymous ? true : false);
    } catch (error: any) {
      this.feedbackService.notifyError(error.message);
    } finally {
      this.feedbackService.closeModal();
    }
  }
}
