import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IonIcon } from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { restaurantOutline, timeOutline, wineOutline } from 'ionicons/icons';

export type SectorChipKey = 'pending' | 'in_progress' | 'ready';

export interface InProgressOrderCardModel {
  id: string;
  tableLabel: string;
  totalLabel: string;
  itemCountLabel: string;
  elapsedLabel: string;
  kitchen: SectorChipKey | null;
  bar: SectorChipKey | null;
}

@Component({
  selector: 'app-in-progress-order-card',
  templateUrl: './in-progress-order-card.component.html',
  styleUrl: './in-progress-order-card.component.scss',
  standalone: true,
  imports: [CommonModule, IonIcon],
})
export class InProgressOrderCardComponent {
  @Input() order!: InProgressOrderCardModel;

  constructor() {
    addIcons({ restaurantOutline, timeOutline, wineOutline });
  }

  // Etiqueta corta del status de un sector. null => sin items en ese sector.
  sectorLabel(key: SectorChipKey | null): string {
    switch (key) {
      case 'pending': return 'en cola';
      case 'in_progress': return 'preparando';
      case 'ready': return 'listo';
      default: return '';
    }
  }
}
