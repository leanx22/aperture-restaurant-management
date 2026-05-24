import { Component, OnInit } from '@angular/core';
import { IonContent } from '@ionic/angular/standalone';
import { HomeAction, ActionsGridComponent } from 'src/app/components/actions-grid/actions-grid.component';
import { addIcons } from 'ionicons';
import { chatbubbleEllipsesOutline } from 'ionicons/icons';

@Component({
  selector: 'app-mozo',
  templateUrl: './mozo.page.html',
  styleUrls: ['./mozo.page.scss'],
  standalone: true,
  imports: [IonContent, ActionsGridComponent]
})
export class MozoPage implements OnInit {
  protected readonly mozoActions: HomeAction[] = [
    {
      title:"Consulta de clientes",
      icon:"chatbubble-ellipses-outline",
      urlRedirect:"/mozo/consultas"
    }
  ];
  
  constructor() {
    addIcons({ chatbubbleEllipsesOutline })
  }

  ngOnInit() {
  }
}
