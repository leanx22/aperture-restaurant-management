import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { IonContent, IonHeader, IonTitle, IonToolbar } from '@ionic/angular/standalone';
import { ActionsGridComponent, HomeAction } from "src/app/components/actions-grid/actions-grid.component";
// import { ActionsGridComponent } from 'src/app/components/actions-grid/actions-grid.component';

@Component({
  selector: 'app-admin',
  templateUrl: './admin.page.html',
  styleUrls: ['./admin.page.scss'],
  standalone: true,
  imports: [ActionsGridComponent]
})
export class AdminPage implements OnInit {
  protected readonly adminActions: HomeAction[] = [
      { 
        title: 'Aprobar Clientes', 
        icon: 'people-outline', 
        urlRedirect: '/admin/aprobar-clientes' // Requerimiento: habilitar clientes registrados
      },
      { 
        title: 'Gestión de Mesas', 
        icon: 'grid-outline', 
        urlRedirect: '/admin/mesas' // Requerimiento: alta de mesas con QR
      },
      { 
        title: 'Alta de Empleados', 
        icon: 'person-add-outline', 
        urlRedirect: '/admin/alta-empleado' // Requerimiento: Dueño/Supervisor cargan staff
      },
      { 
        title: 'Visualizar Encuestas', 
        icon: 'bar-chart-outline', 
        urlRedirect: '/admin/encuestas' // Requerimiento: Gráficos de torta, barra, etc.
      }
    ];
  constructor() { }

  ngOnInit() {
  }

}
