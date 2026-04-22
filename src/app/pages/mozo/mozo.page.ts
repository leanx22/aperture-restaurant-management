import { Component, OnInit } from '@angular/core';
import { IonContent } from '@ionic/angular/standalone';
import { HomeAction, ActionsGridComponent } from 'src/app/components/actions-grid/actions-grid.component';

@Component({
  selector: 'app-mozo',
  templateUrl: './mozo.page.html',
  styleUrls: ['./mozo.page.scss'],
  standalone: true,
  imports: [IonContent, ActionsGridComponent]
})
export class MozoPage implements OnInit {
  protected readonly mozoActions: HomeAction[] = [
    ];
  
  constructor() { }

  ngOnInit() {
  }
}
