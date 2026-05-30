import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { IonContent, IonHeader, IonTitle, IonToolbar } from '@ionic/angular/standalone';

@Component({
  selector: 'app-rock-paper-scissors',
  templateUrl: './rock-paper-scissors.page.html',
  styleUrls: ['./rock-paper-scissors.page.scss'],
  standalone: true,
  imports: [IonContent, IonHeader, IonTitle, IonToolbar, CommonModule, FormsModule]
})
export class RockPaperScissorsPage implements OnInit {

  constructor() { }

  ngOnInit() {
  }

}
