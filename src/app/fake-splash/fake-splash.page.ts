import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { IonContent, IonIcon } from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { personCircleOutline } from 'ionicons/icons';
import { Router } from '@angular/router';

@Component({
  selector: 'app-fake-splash',
  templateUrl: './fake-splash.page.html',
  styleUrls: ['./fake-splash.page.scss'],
  standalone: true,
  imports: [
    IonContent, 
    CommonModule, 
    FormsModule, 
  ]
})
export class FakeSplashPage implements OnInit {
  private router = inject(Router);
  public isLogoImageReady = false;

  constructor() {
    addIcons({ personCircleOutline });
  }

  ngOnInit() {}

  onImageLoaded() {
    setTimeout(() => {
      this.isLogoImageReady = true;
  
      setTimeout(()=>{
        this.router.navigate(['/home'], {replaceUrl: true});
      }, 4000); //Tiempo en el que se va a ir a home en este caso
    }, 1000); //Tiempo que espera para comenzar
  }

}
