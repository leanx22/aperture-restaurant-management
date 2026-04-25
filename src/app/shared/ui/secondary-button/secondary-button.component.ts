import { Component, Input } from '@angular/core';
import { IonButton } from '@ionic/angular/standalone';

@Component({
  selector: 'app-secondary-button',
  templateUrl: './secondary-button.component.html',
  styleUrl: './secondary-button.component.scss',
  imports: [IonButton],
  standalone: true
})
export class SecondaryButtonComponent {
  @Input() type: 'button' | 'submit' = 'button';
  @Input() expand: 'block' | 'full' | undefined;
  @Input() disabled = false;
}
