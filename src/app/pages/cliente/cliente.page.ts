import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { IonContent, IonHeader, IonTitle, IonToolbar } from '@ionic/angular/standalone';

@Component({
  selector: 'app-cliente',
  templateUrl: './cliente.page.html',
  styleUrls: ['./cliente.page.scss'],
  standalone: true,
  imports: [IonContent, IonHeader, IonTitle, IonToolbar, CommonModule, FormsModule]
})
export class ClientePage implements OnInit {
  // protected readonly visibleActions: HomeAction[] = [
  //   { title: 'Ver menu', icon: 'menu-outline' },
  //   { title: 'Escanear QR', icon: 'qr-code-outline' },
  //   { title: 'Mis juegos', icon: 'game-controller-outline' },
  //   { title: 'Pedir cuenta', icon: 'receipt-outline' },
  // ];
  constructor() { }

  ngOnInit() {
  }

}
