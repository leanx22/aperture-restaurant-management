import { CommonModule } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { IonContent, IonSpinner, IonIcon } from '@ionic/angular/standalone';
import { ChatFacade } from 'src/app/services/chat/chat-facade';
import { AuthShellComponent } from 'src/app/shared/ui/auth-shell/auth-shell.component';
import { BrandBackHeaderComponent } from 'src/app/shared/ui/brand-back-header/brand-back-header.component';
import { ConsultasComponent } from "./consultas/consultas.component";
import { DiningSessionService } from 'src/app/services/dining-session/dining-session-service';
import { SupaAuthService } from 'src/app/services/auth/supa-auth-service';
import { UiFeedbackProcess } from 'src/app/services/ui-feedback-process/ui-feedback-process';
import { DiningSession } from 'src/app/services/dining-session/SessionTypes';
import { Session } from '@supabase/supabase-js';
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
    IonSpinner,
    BrandBackHeaderComponent,
    ConsultasComponent
  ]
})
export class ClientChatPage implements OnInit {
  protected authService = inject(SupaAuthService);
  protected chatFacade = inject(ChatFacade);
  private diningService = inject(DiningSessionService);
  private feedbackService = inject(UiFeedbackProcess);

  isWaitingForWaiterResponse = signal<boolean>(false);
  hasActiveConversation = signal<boolean>(false);
  isLoading = signal<boolean>(true);

  current_dining_session: DiningSession | undefined;
  current_session: Session | null = null;

  constructor() { }

  ngOnInit() {}

  async ionViewWillEnter(){
    this.isLoading.set(true);
    try {
      this.current_session = await this.authService.getSession();
      if(!this.current_session) throw new Error("No hay una sesión de usuario activa!");
      
      const role = await this.authService.getUserRole();
      if(role !== "cliente" && role !== "invitado") throw new Error("¡Esto es solo para clientes!");
      
      this.current_dining_session = await this.diningService.getClientActiveSession(this.current_session.user.id);
      
      await this.updateStatus(this.current_dining_session.id);
    } catch(error: any) {
      this.feedbackService.notifyError(error.message);
    } finally {
      this.isLoading.set(false);
    }
  }

  async updateStatus(dining_session_id: string){
    const hasPendingRequests = await this.chatFacade.hasAPendingRequest(dining_session_id);
    this.isWaitingForWaiterResponse.set(hasPendingRequests);

    const hasActiveRequests = await this.chatFacade.hasActiveRequest(dining_session_id);
    this.hasActiveConversation.set(hasActiveRequests);
  }

  async onNewRequest(message: string){
    
    if(!this.current_session) throw new Error("Se necesita una sesión activa para enviar la solicitud de chat!");
    
    const user = this.current_session.user;
    if(!user) throw new Error ("Esto no tendria que pasar nunca. ¡Estás intentando crear una consulta al mozo sin estar logueado!");

    if(!this.current_dining_session) throw new Error("Se necesita tener una dining_session activa para enviar la solicitud de chat");

    this.feedbackService.openModal();

    try{
      const newRequest = await this.chatFacade.createChatRequest({
        dining_session_id: this.current_dining_session.id,
        main_message: message
      });
      await this.chatFacade.sendMessage({
        content: message,
        sender_id: user.id,
        request_id: newRequest.id,
        sender_type: 'cliente'
      })
      await this.updateStatus(this.current_dining_session.id);
    }catch(error: any){
      this.feedbackService.notifyError(error.message);
    }finally{
      this.feedbackService.closeModal();
    }
  }
}
