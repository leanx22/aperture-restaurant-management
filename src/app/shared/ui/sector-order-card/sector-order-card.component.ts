import { Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IonIcon } from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { restaurantOutline, timeOutline } from 'ionicons/icons';

import { PrimaryButtonComponent } from 'src/app/shared/ui/primary-button/primary-button.component';

export type SectorCardStatus = 'pending' | 'in_progress';

export interface SectorOrderCardItem {
  name: string;
  qty: number;
  imageUrl: string | null;
  elaborationTimeLabel: string;
}

export interface SectorOrderCardModel {
  id: string;
  tableLabel: string;
  tablePhotoUrl: string | null;
  elapsedLabel: string;
  totalPrepTimeLabel: string;
  status: SectorCardStatus;
  items: SectorOrderCardItem[];
}

@Component({
  selector: 'app-sector-order-card',
  templateUrl: './sector-order-card.component.html',
  styleUrl: './sector-order-card.component.scss',
  standalone: true,
  imports: [CommonModule, IonIcon, PrimaryButtonComponent],
})
export class SectorOrderCardComponent {
  @Input() order!: SectorOrderCardModel;
  @Input() isProcessing = false;

  @Output() advancePressed = new EventEmitter<void>();

  constructor() {
    addIcons({ restaurantOutline, timeOutline });
  }

  get statusLabel(): string {
    return this.order.status === 'pending' ? 'en cola' : 'preparando';
  }

  get actionLabel(): string {
    return this.order.status === 'pending' ? 'Empezar' : 'Listo';
  }

  onAdvance(): void {
    if (this.isProcessing) return;
    this.advancePressed.emit();
  }
}
