import { Component, inject, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { IonContent, IonIcon } from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { personCircleOutline } from 'ionicons/icons';
import { Router } from '@angular/router';
import { SoundService } from 'src/app/services/sound/sound-service';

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
export class FakeSplashPage implements OnInit, OnDestroy {
  private router = inject(Router);
  private soundService = inject(SoundService);
  private revealTimeoutId: ReturnType<typeof setTimeout> | null = null;
  private navigationTimeoutId: ReturnType<typeof setTimeout> | null = null;
  public isLogoImageReady = false;

  constructor() {
    addIcons({ personCircleOutline });
  }

  ngOnInit() {}

  ngOnDestroy() {
    if (this.revealTimeoutId) {
      clearTimeout(this.revealTimeoutId);
    }

    if (this.navigationTimeoutId) {
      clearTimeout(this.navigationTimeoutId);
    }
  }

  onImageLoaded() {
    this.revealTimeoutId = setTimeout(() => {
      this.isLogoImageReady = true;
      this.soundService.playStartupSound();
  
      this.navigationTimeoutId = setTimeout(() => {
        this.router.navigate(['/login'], {replaceUrl: true});
        console.log("p")
      }, 4000); //Tiempo en el que se va a ir a home en este caso
    }, 1000); //Tiempo que espera para comenzar
  }

}
