import { Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IonIcon } from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { cashOutline, restaurantOutline, timeOutline, wineOutline } from 'ionicons/icons';

import { PrimaryButtonComponent } from 'src/app/shared/ui/primary-button/primary-button.component';

export type SectorChipKey = 'pending' | 'in_progress' | 'ready';

export interface InProgressOrderCardItem {
  name: string;
  qty: number;
  imageUrl: string | null;
}

export interface InProgressOrderCardSector {
  label: 'Cocina' | 'Bar';
  icon: 'restaurant-outline' | 'wine-outline';
  status: SectorChipKey;
  statusLabel: string;
  items: InProgressOrderCardItem[];
}

export type InProgressOrderStatus = 'accepted' | 'in_progress' | 'ready' | 'bill_requested' | 'paid';

export interface InProgressOrderCardModel {
  id: string;
  tableLabel: string;
  tablePhotoUrl: string | null;
  elapsedLabel: string;
  totalLabel: string;
  status: InProgressOrderStatus;
  sectors: InProgressOrderCardSector[];
}

@Component({
  selector: 'app-in-progress-order-card',
  templateUrl: './in-progress-order-card.component.html',
  styleUrl: './in-progress-order-card.component.scss',
  standalone: true,
  imports: [CommonModule, IonIcon, PrimaryButtonComponent],
})
export class InProgressOrderCardComponent {
  @Input() order!: InProgressOrderCardModel;
  @Input() isProcessing = false;

  @Output() deliver = new EventEmitter<string>();
  @Output() confirmPayment = new EventEmitter<string>();

  protected get isReady(): boolean {
    return this.order?.status === 'ready';
  }

  protected get isBillRequested(): boolean {
    return this.order?.status === 'bill_requested';
  }

  protected get isPaid(): boolean {
    return this.order?.status === 'paid';
  }

  constructor() {
    addIcons({ cashOutline, restaurantOutline, timeOutline, wineOutline });
  }

  onDeliver(): void {
    if (this.isProcessing || !this.isReady) return;
    this.deliver.emit(this.order.id);
  }

  onConfirmPayment(): void {
    if (this.isProcessing || !this.isPaid) return;
    this.confirmPayment.emit(this.order.id);
  }
}
