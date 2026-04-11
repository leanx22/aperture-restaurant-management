import { Component, EventEmitter, Input, Output } from '@angular/core';
import { IonIcon } from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { personOutline } from 'ionicons/icons';

@Component({
  selector: 'app-profile-picker-card',
  templateUrl: './profile-picker-card.component.html',
  styleUrl: './profile-picker-card.component.scss',
  imports: [IonIcon]
})
export class ProfilePickerCardComponent {
  constructor() {
    addIcons({ personOutline });
  }

  @Input() displayName = '';
  @Input() imagePath?: string;
  @Input() selected = false;
  @Input() variant: 'photo' | 'guest' = 'photo';
  @Output() pressed = new EventEmitter<void>();
}
