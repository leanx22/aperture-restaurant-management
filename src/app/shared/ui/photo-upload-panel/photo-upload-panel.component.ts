import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';
import { IonIcon } from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { cameraOutline, chevronBackOutline, chevronForwardOutline, imagesOutline, trashOutline } from 'ionicons/icons';

@Component({
  selector: 'app-photo-upload-panel',
  templateUrl: './photo-upload-panel.component.html',
  styleUrl: './photo-upload-panel.component.scss',
  standalone: true,
  imports: [CommonModule, IonIcon]
})
export class PhotoUploadPanelComponent {
  constructor() {
    addIcons({ cameraOutline, imagesOutline, chevronBackOutline, chevronForwardOutline, trashOutline });
  }

  @Input() title = 'Cargá 3 imágenes';
  @Input() helperText = '';
  @Input() emptyTitle = 'Todavía no cargaste imágenes';
  @Input() emptyDescription = 'Podés tomar fotos nuevas o elegirlas desde la galería del dispositivo.';
  @Input() photosPreviews: string[] = [];
  @Input() activePhotoIndex = 0;
  @Input() remainingPhotosCount = 3;
  @Input() disableAddActions = false;
  @Input() photoError = '';

  @Output() takePhoto = new EventEmitter<void>();
  @Output() selectFromGallery = new EventEmitter<void>();
  @Output() removePhoto = new EventEmitter<number>();
  @Output() previousPhoto = new EventEmitter<void>();
  @Output() nextPhoto = new EventEmitter<void>();
  @Output() selectPhoto = new EventEmitter<number>();

  get hasPhotoPreview(): boolean {
    return this.photosPreviews.length > 0;
  }

  get activePhotoPreview(): string {
    return this.photosPreviews[this.activePhotoIndex] ?? '';
  }

  get photoSlots(): Array<{ preview: string | null; index: number; filled: boolean }> {
    return Array.from({ length: 3 }, (_, index) => ({
      preview: this.photosPreviews[index] ?? null,
      index,
      filled: index < this.photosPreviews.length,
    }));
  }
}
