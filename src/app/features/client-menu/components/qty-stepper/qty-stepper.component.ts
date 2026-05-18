import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';
import { IonIcon } from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { addOutline, removeOutline } from 'ionicons/icons';

@Component({
  selector: 'app-qty-stepper',
  templateUrl: './qty-stepper.component.html',
  styleUrls: ['./qty-stepper.component.scss'],
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [IonIcon],
})
export class QtyStepperComponent {
  @Input({ required: true }) qty = 0;
  @Input() productName = '';
  @Input() size: 'sm' | 'md' = 'sm';
  @Input() disabled = false;
  @Output() add = new EventEmitter<void>();
  @Output() remove = new EventEmitter<void>();

  constructor() {
    addIcons({ addOutline, removeOutline });
  }

  protected onAdd(event: Event): void {
    event.stopPropagation();
    if (this.disabled) return;
    this.add.emit();
  }

  protected onRemove(event: Event): void {
    event.stopPropagation();
    if (this.disabled) return;
    this.remove.emit();
  }
}
