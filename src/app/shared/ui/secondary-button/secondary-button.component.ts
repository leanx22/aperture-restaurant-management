import { Component, Input } from '@angular/core';
import { IonButton } from '@ionic/angular/standalone';

@Component({
  selector: 'app-secondary-button',
  templateUrl: './secondary-button.component.html',
  styleUrls: ['./secondary-button.component.scss'],
  imports: [IonButton],
  standalone: true
})
export class SecondaryButtonComponent {
  @Input() type: 'button' | 'submit' = 'button';
  @Input() expand: 'block' | 'full' | undefined;
  @Input() variant: 'danger' | 'warning' | 'success' | undefined;
  @Input() size: 'small' | 'medium' | 'large' = 'medium';
  @Input() disabled = false;

  get classes(): string {
    return `secondary-button ${this.variant ? `secondary-button--${this.variant}` : ''} ${this.size ? `secondary-button--${this.size}` : ''}`;
  }
}
