import { Component, OnInit } from '@angular/core';
import { IonSpinner } from "@ionic/angular/standalone";

@Component({
  selector: 'app-modal-status',
  templateUrl: './modal-status.component.html',
  styleUrls: ['./modal-status.component.scss'],
  imports: [IonSpinner],
})
export class ModalStatusComponent  implements OnInit {

  constructor() { }

  ngOnInit() {}

}
