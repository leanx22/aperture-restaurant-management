import { Component, Input } from '@angular/core';
import { IonButton } from '@ionic/angular/standalone';

@Component({
  selector: 'app-primary-button',
  templateUrl: './primary-button.component.html',
  styleUrl: './primary-button.component.scss',
  imports: [IonButton],
  standalone: true
})
export class PrimaryButtonComponent {
  @Input() type: 'button' | 'submit' = 'button';
  @Input() expand: 'block' | 'full' | undefined = 'block';
  @Input() disabled = false;
  @Input() size: 'small' | 'medium' | 'large' = 'medium';

  get classes(): string {
    return `primary-button ${this.size ? `primary-button--${this.size}` : ''}`;
  }
}
