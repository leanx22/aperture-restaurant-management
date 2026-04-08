import { Component, EventEmitter, Input, Output } from '@angular/core';

@Component({
  selector: 'app-profile-picker-card',
  templateUrl: './profile-picker-card.component.html',
  styleUrl: './profile-picker-card.component.scss'
})
export class ProfilePickerCardComponent {
  @Input() displayName = '';
  @Input() imagePath?: string;
  @Input() selected = false;
  @Input() variant: 'photo' | 'guest' = 'photo';
  @Output() pressed = new EventEmitter<void>();
}
