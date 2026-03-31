import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { IonContent, IonHeader, IonTitle, IonToolbar, IonIcon, IonList, IonItem, IonInput, IonButton, IonAvatar, IonGrid, IonRow, IonCol } from '@ionic/angular/standalone';

@Component({
  selector: 'app-login',
  templateUrl: './login.page.html',
  styleUrls: ['./login.page.scss'],
  standalone: true,
  imports: [
    IonContent,
    CommonModule,
    FormsModule,
    IonIcon,
    IonList,
    IonItem,
    IonInput,
    IonButton,
    IonAvatar,
    IonGrid,
    IonRow,
    IonCol
]
})
export class LoginPage implements OnInit {

  preProfiles = [ //Hardcodeado de una, puede ir a un service si molesta acá
    { 
      name: 'Admin01', 
      username: 'admin01', 
      pass: '123', 
      imagePath: 'https://ionicframework.com/docs/img/demos/avatar.svg' 
    },
    { 
      name: 'Admin02', 
      username: 'admin2', 
      pass: '123', 
      imagePath: 'https://ionicframework.com/docs/img/demos/avatar.svg' 
    },
    { 
      name: 'Admin03', 
      username: 'admin3', 
      pass: '123', 
      imagePath: 'https://ionicframework.com/docs/img/demos/avatar.svg' 
    }
  ];

  constructor() { }

  ngOnInit() {
  }

}
