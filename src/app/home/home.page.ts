import { Component, inject, OnInit } from '@angular/core';
import { IonHeader, IonToolbar, IonTitle, IonContent, IonButton } from '@ionic/angular/standalone';
import { SupaAuthService } from '../services/auth/supa-auth-service';
import { Router } from '@angular/router';
import { Session } from '@supabase/supabase-js';

@Component({
  selector: 'app-home',
  templateUrl: 'home.page.html',
  styleUrls: ['home.page.scss'],
  imports: [IonHeader, IonToolbar, IonTitle, IonContent, IonButton],
})
export class HomePage implements OnInit {
  private supaAuthService = inject(SupaAuthService);
  private router = inject(Router);
  userEmail: string = "..."

  constructor() {}

  //Funcion de prueba para demostrar como podemos agarrar data del user para mostrar en front.
  async ngOnInit(){
    try{
      //Fijense que uso getSession y no getUser por lo que expliqué en el service.
      const userSession= await this.supaAuthService.getSession();
      if(userSession && userSession.user.email){
        this.userEmail = userSession.user.email
      }else{
        this.userEmail = "Usuario sin correo";
      }
    }catch(error){
      console.error("Hubo un error al obtener la data de sesión: ", error);
      this.userEmail = "Que porquería loco"
    }
  }

  async logOut(){
    await this.supaAuthService.logOut();
    this.router.navigate(["/login"]);
  }
}
