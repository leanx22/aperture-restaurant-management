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

  constructor() { }

  ngOnInit() {}

  async ionViewWillEnter(){
    this.isLoading.set(true);
    try {
      const session = await this.authService.getSession();
      if(!session) throw new Error("No hay una sesión de usuario activa!");
      
      const role = await this.authService.getUserRole();
      if(role !== "cliente" && role !== "invitado") throw new Error("¡Esto es solo para clientes!");
      
      const current_dining_session = await this.diningService.getClientActiveSession(session.user.id);
      await this.updateStatus(current_dining_session.id);
    } catch(error: any) {
      this.feedbackService.notifyError(error.message);
    } finally {
      this.isLoading.set(false);
    }
  }

  async updateStatus(dining_session_id: string){
    const waitingAcceptance = await this.chatFacade.isWaitingRequestAcceptance(dining_session_id);
    this.isWaitingForWaiterResponse.set(waitingAcceptance);

    const activeRequests = await this.chatFacade.getRequestFromSession(dining_session_id);
    
    let hasActive = false;
    for (const request of activeRequests) {
      const isConvActive = await this.chatFacade.hasActiveConversation(request.id);
      if (isConvActive) {
        hasActive = true;
        break;
      }
    }
    
    this.hasActiveConversation.set(hasActive);
  }

  async onNewRequest(message: string){
    this.feedbackService.openModal();
    const user = await this.authService.getUser();
    if(!user){
      console.error("Esto no tendria que pasar nunca. ¡Estás intentando crear una consulta al mozo sin estar logueado!");
      this.feedbackService.closeModal();
      return;
    }
    
    try{
      const client_dining_session = await this.diningService.getClientActiveSession(user.id);
      await this.chatFacade.createChatRequest(client_dining_session.id, message);
      await this.updateStatus(client_dining_session.id);
    }catch(error: any){
      this.feedbackService.notifyError(error.message);
    }finally{
      this.feedbackService.closeModal();
    }
  }
}
