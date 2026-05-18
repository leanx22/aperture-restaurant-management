import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IonIcon, IonModal } from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { chevronBackOutline, chevronForwardOutline, closeOutline } from 'ionicons/icons';

@Component({
  selector: 'app-menu-image-carousel',
  templateUrl: './menu-image-carousel.component.html',
  styleUrls: ['./menu-image-carousel.component.scss'],
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, IonIcon, IonModal],
})
export class MenuImageCarouselComponent {
  @Input({ required: true }) isOpen = false;
  @Input() title = '';
  @Input() imageUrls: string[] = [];
  @Output() closed = new EventEmitter<void>();

  protected index = signal(0);

  constructor() {
    addIcons({ chevronBackOutline, chevronForwardOutline, closeOutline });
  }

  protected onWillPresent(): void {
    this.index.set(0);
  }

  protected onPrev(): void {
    const total = this.imageUrls.length;
    if (total === 0) return;
    this.index.set((this.index() - 1 + total) % total);
  }

  protected onNext(): void {
    const total = this.imageUrls.length;
    if (total === 0) return;
    this.index.set((this.index() + 1) % total);
  }

  protected onDismissed(): void {
    this.closed.emit();
  }
}
