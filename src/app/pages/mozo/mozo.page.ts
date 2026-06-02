import { Component } from '@angular/core';
import { IonContent } from '@ionic/angular/standalone';
import { ActionsGridComponent, HomeAction } from 'src/app/components/actions-grid/actions-grid.component';

@Component({
  selector: 'app-mozo',
  templateUrl: './mozo.page.html',
  styleUrls: ['./mozo.page.scss'],
  standalone: true,
  imports: [IonContent, ActionsGridComponent],
})
export class MozoPage {
  protected readonly mozoActions: HomeAction[] = [
    {
      title: 'Mis pedidos',
      icon: 'receipt-outline',
      urlRedirect: '/mozo/pedidos',
    },
    {
      title: 'Mis consultas',
      icon: 'chatbubble-ellipses-outline',
      urlRedirect: '/mozo/consultas',
    },
  ];
}
