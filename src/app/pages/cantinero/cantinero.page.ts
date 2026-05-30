import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { IonContent } from '@ionic/angular/standalone';
import { ActionsGridComponent, HomeAction } from "src/app/components/actions-grid/actions-grid.component";

@Component({
  selector: 'app-cantinero',
  templateUrl: './cantinero.page.html',
  styleUrls: ['./cantinero.page.scss'],
  standalone: true,
  imports: [IonContent, CommonModule, FormsModule, ActionsGridComponent]
})
export class CantineroPage implements OnInit {

  protected readonly cantineroActions: HomeAction[] = [
    {
      title: 'Pedidos pendientes',
      icon: 'wine-outline',
      urlRedirect: '/cantinero/pedidos'
    },
    {
      title: 'Agregar bebida',
      icon: 'beer-outline',
      urlRedirect: '/cantinero/new-product'
    }
  ];

  constructor() { }

  ngOnInit() {
  }

}
