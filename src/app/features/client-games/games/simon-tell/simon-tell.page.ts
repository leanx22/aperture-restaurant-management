import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { IonContent, IonHeader, IonTitle, IonToolbar } from '@ionic/angular/standalone';

@Component({
  selector: 'app-simon-tell',
  templateUrl: './simon-tell.page.html',
  styleUrls: ['./simon-tell.page.scss'],
  standalone: true,
  imports: [IonContent, IonHeader, IonTitle, IonToolbar, CommonModule, FormsModule]
})
export class SimonTellPage implements OnInit {

  constructor() { }

  ngOnInit() {
  }

}
