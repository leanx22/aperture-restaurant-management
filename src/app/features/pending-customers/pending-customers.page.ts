import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { IonContent, IonHeader, IonTitle, IonToolbar } from '@ionic/angular/standalone';

@Component({
  selector: 'app-pending-customers',
  templateUrl: './pending-customers.page.html',
  styleUrls: ['./pending-customers.page.scss'],
  standalone: true,
  imports: [IonContent, IonHeader, IonTitle, IonToolbar, CommonModule, FormsModule]
})
export class PendingCustomersPage implements OnInit {

  constructor() { }

  ngOnInit() {
  }

}
