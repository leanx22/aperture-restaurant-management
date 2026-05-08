import { CommonModule } from '@angular/common';
import { Component, EventEmitter, HostBinding, Input, Output } from '@angular/core';
import { IonIcon } from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { cameraOutline } from 'ionicons/icons';

@Component({
  selector: 'app-single-photo-upload',
  templateUrl: './single-photo-upload.component.html',
  styleUrl: './single-photo-upload.component.scss',
  standalone: true,
  imports: [CommonModule, IonIcon]
})
export class SinglePhotoUploadComponent {
  constructor() {
    addIcons({ cameraOutline });
  }

  @Input() label = 'Foto *';
  @Input() previewUrl: string | null = null;
  @Input() error = '';
  @Input() emptyText = 'Tomar foto';
  @Input() changeText = 'Tocá para cambiar la foto';
  @Input() helperText = '';
  @Input() imageAlt = 'Foto cargada';
  @Input() variant: 'rectangle' | 'avatar' = 'rectangle';

  @HostBinding('class.single-photo-upload--avatar')
  get isAvatarVariant(): boolean {
    return this.variant === 'avatar';
  }

  @Output() pickPhoto = new EventEmitter<void>();
}
