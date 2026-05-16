import { Component, EventEmitter, Input, Output } from '@angular/core';
import { addIcons } from 'ionicons';
import { peopleOutline, restaurantOutline } from 'ionicons/icons';
import { IonIcon, IonImg } from '@ionic/angular/standalone';

import { PrimaryButtonComponent } from 'src/app/shared/ui/primary-button/primary-button.component';

export interface AvailableTableCardModel {
  id: number;
  capacity: number;
  typeLabel: string;
  typeKey: 'standard' | 'vip' | 'low_movility';
  photoUrl: string;
}

@Component({
  selector: 'app-available-table-card',
  templateUrl: './available-table-card.component.html',
  styleUrl: './available-table-card.component.scss',
  standalone: true,
  imports: [IonIcon, IonImg, PrimaryButtonComponent],
})
export class AvailableTableCardComponent {
  @Input() option!: AvailableTableCardModel;
  @Input() isProcessing = false;

  @Output() picked = new EventEmitter<AvailableTableCardModel>();

  constructor() {
    addIcons({ peopleOutline, restaurantOutline });
  }

  onPickClicked(): void {
    if (this.isProcessing) return;
    this.picked.emit(this.option);
  }
}
