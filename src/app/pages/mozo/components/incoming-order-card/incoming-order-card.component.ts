import { Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IonIcon } from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { cashOutline, restaurantOutline, timeOutline } from 'ionicons/icons';

export interface IncomingOrderCardModel {
  id: string;
  tableLabel: string;
  totalLabel: string;
  estimatedLabel: string;
  itemCountLabel: string;
  waitingLabel: string;
}

@Component({
  selector: 'app-incoming-order-card',
  templateUrl: './incoming-order-card.component.html',
  styleUrl: './incoming-order-card.component.scss',
  standalone: true,
  imports: [CommonModule, IonIcon],
})
export class IncomingOrderCardComponent {
  @Input() order!: IncomingOrderCardModel;
  @Input() isProcessing = false;

  @Output() pressed = new EventEmitter<IncomingOrderCardModel>();

  constructor() {
    addIcons({ cashOutline, restaurantOutline, timeOutline });
  }

  onPress(): void {
    if (this.isProcessing) return;
    this.pressed.emit(this.order);
  }
}
