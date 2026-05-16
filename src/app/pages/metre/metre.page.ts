import { Component, OnInit } from '@angular/core';
import { IonContent } from '@ionic/angular/standalone';
import { HomeAction, ActionsGridComponent } from 'src/app/components/actions-grid/actions-grid.component';

@Component({
  selector: 'app-metre',
  templateUrl: './metre.page.html',
  styleUrls: ['./metre.page.scss'],
  standalone: true,
  imports: [IonContent, ActionsGridComponent]
})
export class MetrePage implements OnInit {
  
  protected readonly metreActions: HomeAction[] = [
      {
        title: 'Crear cliente',
        icon: 'person-add-outline',
        urlRedirect: '/metre/crear-cliente' // Requerimiento: Dueño/Supervisor cargan staff
      },
      {
        title: 'Lista de espera',
        icon: 'people-outline',
        urlRedirect: '/metre/lista-espera'
      }
    ];

  constructor() { }

  ngOnInit() {
  }


}
