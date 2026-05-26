import { Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IonIcon } from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { restaurantOutline, timeOutline, wineOutline } from 'ionicons/icons';

import { PrimaryButtonComponent } from 'src/app/shared/ui/primary-button/primary-button.component';
import { SecondaryButtonComponent } from 'src/app/shared/ui/secondary-button/secondary-button.component';

export interface IncomingOrderCardItem {
  name: string;
  qty: number;
  imageUrl: string | null;
}

export interface IncomingOrderCardSector {
  label: 'Cocina' | 'Bar';
  icon: 'restaurant-outline' | 'wine-outline';
  items: IncomingOrderCardItem[];
}

export interface IncomingOrderCardModel {
  id: string;
  tableLabel: string;
  tablePhotoUrl: string | null;
  sentAtLabel: string;
  estimatedTimeLabel: string;
  totalLabel: string;
  sectors: IncomingOrderCardSector[];
}

@Component({
  selector: 'app-incoming-order-card',
  templateUrl: './incoming-order-card.component.html',
  styleUrl: './incoming-order-card.component.scss',
  standalone: true,
  imports: [CommonModule, IonIcon, PrimaryButtonComponent, SecondaryButtonComponent],
})
export class IncomingOrderCardComponent {
  @Input() order!: IncomingOrderCardModel;
  @Input() isProcessing = false;

  @Output() accept = new EventEmitter<string>();
  @Output() reject = new EventEmitter<string>();

  constructor() {
    addIcons({ restaurantOutline, timeOutline, wineOutline });
  }

  onAccept(): void {
    if (this.isProcessing) return;
    this.accept.emit(this.order.id);
  }

  onReject(): void {
    if (this.isProcessing) return;
    this.reject.emit(this.order.id);
  }
}
