import { Component, EventEmitter, Input, Output } from '@angular/core';
import { IonIcon } from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { star, starOutline } from 'ionicons/icons';

@Component({
  selector: 'app-star-rating',
  templateUrl: './star-rating.component.html',
  styleUrl: './star-rating.component.scss',
  imports: [IonIcon],
  standalone: true,
})
export class StarRatingComponent {
  @Input() value = 0;
  @Input() max = 5;
  @Input() disabled = false;
  @Output() valueChange = new EventEmitter<number>();

  protected readonly positions = [1, 2, 3, 4, 5];

  constructor() {
    addIcons({ star, starOutline });
  }

  onSelect(position: number): void {
    if (this.disabled) return;
    const next = position === this.value ? 0 : position;
    this.value = next;
    this.valueChange.emit(next);
  }
}
