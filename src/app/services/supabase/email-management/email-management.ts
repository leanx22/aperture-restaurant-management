import { Injectable } from '@angular/core';
import { Component, inject } from '@angular/core';
import { SUPABASE_CLIENT } from 'src/app/tokens/supabase/supabase.token';
import { environment } from 'src/environments/environment.prod';
import { acceptClientHtml, rejectClientHtml } from './html-template.helper';

interface EmailResponse {
  success: boolean;
  message: string;
}

@Injectable({
  providedIn: 'root',
})

export class EmailManagement {
  private supabase = inject(SUPABASE_CLIENT);
  private mailTrapToken = environment.mailTrapToken;

  async sendEmail(email: string, subjectEmail: string, html: string): Promise<EmailResponse> {
      
      const { data, error } = await this.supabase.functions.invoke('email-sandbox-send', {
        body: { 
          email, 
          htmlEmail: html, 
          mailTrapToken: this.mailTrapToken, 
          subjectEmail: subjectEmail 
        }
      });

      // Si hubo un error de red o la función falló críticamente antes de retornar nuestro JSON
      if (error) {
        return { 
          success: false, 
          message: `Error de invocación: ${error.message}` 
        };
      }

      // Retornamos directamente el data, que ya contiene { success, message }
      return data as EmailResponse;
    }
    

    async sendRejectClientEmail(email: string, subjectEmail: string, fullNameClient: string, motiveOfReject : string): Promise<EmailResponse>{
      return await this.sendEmail(email, subjectEmail, rejectClientHtml(fullNameClient, motiveOfReject));
    }

    async sendAcceptClientEmail(email: string, subjectEmail: string, fullNameClient: string): Promise<EmailResponse> {
      return await this.sendEmail(email, subjectEmail, acceptClientHtml(fullNameClient));
      }    
}
