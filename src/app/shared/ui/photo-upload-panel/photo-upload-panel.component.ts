import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';
import { IonIcon } from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { cameraOutline, chevronBackOutline, chevronForwardOutline, imagesOutline, trashOutline } from 'ionicons/icons';

type PhotoOrientation = 'landscape' | 'portrait' | 'square';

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

  activePhotoOrientation: PhotoOrientation = 'landscape';

  get hasPhotoPreview(): boolean {
    return this.photosPreviews.length > 0;
  }

  get activePhotoPreview(): string {
    return this.photosPreviews[this.activePhotoIndex] ?? '';
  }

  onImageLoad(event: Event): void {
    const image = event.target as HTMLImageElement | null;

    if (!image) {
      return;
    }

    const { naturalWidth, naturalHeight } = image;

    if (naturalWidth === naturalHeight) {
      this.activePhotoOrientation = 'square';
      return;
    }

    this.activePhotoOrientation = naturalHeight > naturalWidth ? 'portrait' : 'landscape';
  }
}
