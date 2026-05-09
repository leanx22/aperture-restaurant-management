import { Component, OnInit } from '@angular/core';
import { IonContent } from '@ionic/angular/standalone';
import { ActionsGridComponent, HomeAction } from "src/app/components/actions-grid/actions-grid.component";

@Component({
  selector: 'app-cliente',
  templateUrl: './cliente.page.html',
  styleUrls: ['./cliente.page.scss'],
  standalone: true,
  imports: [IonContent, ActionsGridComponent]
})
export class ClientePage implements OnInit {
  // protected readonly visibleActions: HomeAction[] = [
  //   { title: 'Ver menu', icon: 'menu-outline' },
  //   { title: 'Escanear QR', icon: 'qr-code-outline' },
  //   { title: 'Mis juegos', icon: 'game-controller-outline' },
  //   { title: 'Pedir cuenta', icon: 'receipt-outline' },
  // ];


    protected readonly clienteActions: HomeAction[] = [
      {
        title: 'Ingresar al local',
        icon: 'qr-code-outline',
        urlRedirect: '/cliente/ingresar'
      }
      ];

  constructor() { }

  ngOnInit() {
  }

}
