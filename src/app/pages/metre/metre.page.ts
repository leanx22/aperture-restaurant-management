import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { IonContent, IonHeader, IonTitle, IonToolbar } from '@ionic/angular/standalone';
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
    ];

  constructor() { }

  ngOnInit() {
  }

}
