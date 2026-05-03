import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { IonContent, IonButton } from '@ionic/angular/standalone';
import { EmailManagement } from 'src/app/services/supabase/email-management/email-management';
import { UiFeedbackProcess } from 'src/app/services/ui-feedback-process/ui-feedback-process';


@Component({
  selector: 'app-pending-customers',
  templateUrl: './pending-customers.page.html',
  styleUrls: ['./pending-customers.page.scss'],
  standalone: true,
  imports: [IonContent, CommonModule, FormsModule, IonButton]
})
export class PendingCustomersPage implements OnInit {

    private emailService = inject(EmailManagement)
    private reportService = inject(UiFeedbackProcess);


    async sendEmailRejectClient(email: string, subjectEmail: string, fullNameClient: string, motiveOfReject : string) {
        const response = await this.emailService.sendRejectClientEmail(email, subjectEmail, fullNameClient, motiveOfReject);

        if(response.success){
            this.reportService.toastMessage("Se envio el email correctamente", 'success' , 6000);
            return;
        }

        this.reportService.toastMessage(response.message, 'warning' , 6000);

    }

    async sendEmailAcceptClient(email: string, subjectEmail: string, fullNameClient: string) {
        const response = await this.emailService.sendAcceptClientEmail(email, subjectEmail, fullNameClient);
        if(response.success){
            this.reportService.toastMessage("Se envio el email correctamente", 'success' , 6000);
            return;
        }

        this.reportService.toastMessage(response.message, 'warning' , 6000);
        console.log(response.message);

    }

    constructor() { }

    ngOnInit() {
    }

}
