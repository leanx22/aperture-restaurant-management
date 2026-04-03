import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { IonContent, IonList, IonItem, IonInput, IonButton, IonAvatar, IonGrid, IonRow, IonCol } from '@ionic/angular/standalone';
import { SupaAuthService } from 'src/app/services/auth/supa-auth-service';
import { Router } from '@angular/router';

@Component({
  selector: 'app-login',
  templateUrl: './login.page.html',
  styleUrls: ['./login.page.scss'],
  standalone: true,
  imports: [
    IonContent,
    CommonModule,
    FormsModule,
    IonList,
    IonItem,
    IonInput,
    IonButton,
    IonAvatar,
    IonGrid,
    IonRow,
    IonCol,

]
})
export class LoginPage implements OnInit {

  private supabaseService = inject(SupaAuthService);
  private router = inject(Router);

  inputEmail: string = "";
  inputPassword: string = "";

  //Hardcodeado de una xd, después tiremoslo en un service o lo importamos como json si es que molesta acá, ni idea.
  preProfiles = [
    {
      email:"admin1@email.com",
      name: 'Admin01', 
      username: 'admin01', 
      pass: '123', 
      imagePath: 'https://ionicframework.com/docs/img/demos/avatar.svg' 
    },
    { 
      email:"admin2@email.com",
      name: 'Admin02', 
      username: 'admin2', 
      pass: '123', 
      imagePath: 'https://ionicframework.com/docs/img/demos/avatar.svg' 
    },
    { 
      email:"admin3@email.com",
      name: 'Admin03', 
      username: 'admin3', 
      pass: '123', 
      imagePath: 'https://ionicframework.com/docs/img/demos/avatar.svg' 
    }
  ];

  constructor() { }

  ngOnInit() {}

  autoFillLogin(profile: any){
    this.inputEmail = profile.email;
    this.inputPassword = profile.pass;
  }

  async login(){
    //Aca podemos activar una barra de carga o loader
    const {data, error} = await this.supabaseService.login(this.inputEmail, this.inputPassword);
    if(error){
      console.error("Error de inicio de sesión: ", error.message);
    }else{
      console.log("LogIn correcto: ", data)
      this.router.navigate(["/home"]);
    }
    //Aca la desactivamos
  }

}
