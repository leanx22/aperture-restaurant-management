import { Component, EventEmitter, Input, Output, signal } from '@angular/core';
import { addIcons } from 'ionicons';
import { checkmarkOutline, closeOutline } from 'ionicons/icons';

import { PendingClient } from 'src/app/shared/types/client/ClientTypes';

import { IonImg, IonIcon } from '@ionic/angular/standalone';
import { SecondaryButtonComponent } from 'src/app/shared/ui/secondary-button/secondary-button.component';
import { StatusBadgeComponent } from 'src/app/shared/ui/status-badge/status-badge.component';

const SWIPE_THRESHOLD = 60;
const SWIPE_MAX = 100;

@Component({
    selector: 'app-pending-customer-card',
    templateUrl: './pending-customer-card.component.html',
    styleUrl: './pending-customer-card.component.scss',
    standalone: true,
    imports: [
        IonImg,
        IonIcon,
        SecondaryButtonComponent,
        StatusBadgeComponent
    ]
})
export class PendingCustomerCardComponent {
    @Input() client!: PendingClient;
    @Input() isProcessing = false;

    @Output() approved = new EventEmitter<PendingClient>();
    @Output() rejected = new EventEmitter<PendingClient>();

    swipeX = signal(0);
    isSwiping = signal(false);
    swipeProgress = signal(0);

    private startX = 0;

    constructor() {
        addIcons({ checkmarkOutline, closeOutline });
    }

    onTouchStart(event: TouchEvent): void {
        if (this.isProcessing || this.client.status !== 'pending') return;
        this.startX = event.touches[0].clientX;
        this.isSwiping.set(true);
    }

    onTouchMove(event: TouchEvent): void {
        if (!this.isSwiping()) return;
        const currentX = event.touches[0].clientX;
        const diff = Math.max(-SWIPE_MAX, Math.min(SWIPE_MAX, currentX - this.startX));
        this.swipeX.set(diff);
        this.swipeProgress.set(diff / SWIPE_MAX);
    }

    onTouchEnd(): void {
        if (!this.isSwiping()) return;
        const x = this.swipeX();
        if (x > SWIPE_THRESHOLD) {
            this.onApprove();
        } else if (x < -SWIPE_THRESHOLD) {
            this.onReject();
        }
        this.swipeX.set(0);
        this.swipeProgress.set(0);
        this.isSwiping.set(false);
    }

    onApprove(): void {
        if (this.isProcessing) return;
        this.approved.emit(this.client);
    }

    onReject(): void {
        if (this.isProcessing) return;
        this.rejected.emit(this.client);
    }
}
