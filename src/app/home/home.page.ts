import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IonContent } from '@ionic/angular/standalone';
import { SupaAuthService } from '../services/auth/supa-auth-service';
import { Router } from '@angular/router';
import { PrimaryButtonComponent } from '../shared/ui/primary-button/primary-button.component';

@Component({
  selector: 'app-home',
  templateUrl: 'home.page.html',
  styleUrls: ['home.page.scss'],
  imports: [CommonModule, IonContent, PrimaryButtonComponent],
})
export class HomePage implements OnInit {
  private supaAuthService = inject(SupaAuthService);
  private router = inject(Router);
  userEmail = '...';
  userDisplayName = 'Usuario';
  sessionStatus = 'Cargando sesión...';

  constructor() {}

  async ngOnInit(){
    try{
      const userSession= await this.supaAuthService.getSession();
      if(userSession && userSession.user.email){
        this.userEmail = userSession.user.email;
        this.userDisplayName = this.userEmail.split('@')[0];
        this.sessionStatus = 'Sesión activa';
      }else{
        this.userEmail = 'Usuario sin correo';
        this.sessionStatus = 'Sesión iniciada sin correo visible';
      }
    }catch(error){
      console.error('Hubo un error al obtener la data de sesión: ', error);
      this.userEmail = 'No disponible';
      this.sessionStatus = 'No se pudo cargar la sesión';
    }
  }

  async logOut(){
    try {
      await this.supaAuthService.logOut();
      this.router.navigate(["/login"]);
    } catch (error) {
      console.error('No se pudo cerrar sesion:', error);
    }
  }
}
