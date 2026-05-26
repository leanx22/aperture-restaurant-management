import { Component, OnInit } from '@angular/core';
import { IonContent } from '@ionic/angular/standalone';
import { HomeAction, ActionsGridComponent } from 'src/app/components/actions-grid/actions-grid.component';

@Component({
  selector: 'app-cocinero',
  templateUrl: './cocinero.page.html',
  styleUrls: ['./cocinero.page.scss'],
  standalone: true,
  imports: [IonContent, ActionsGridComponent]
})
export class CocineroPage implements OnInit {
  protected readonly cocineroActions: HomeAction[] = [
    {
      title: "Pedidos pendientes",
      icon: "restaurant-outline",
      urlRedirect: "/cocinero/pedidos"
    },
    {
      title: "Nueva preparación",
      icon: "pizza-outline",
      urlRedirect: "/cocinero/new-product"
    }
  ];
  constructor() { }

  ngOnInit() {
  }

}
