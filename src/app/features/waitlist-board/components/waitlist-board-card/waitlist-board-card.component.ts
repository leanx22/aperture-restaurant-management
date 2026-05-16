import { Component, EventEmitter, Input, Output } from '@angular/core';
import { addIcons } from 'ionicons';
import { peopleOutline, personOutline, restaurantOutline, timeOutline } from 'ionicons/icons';
import { IonIcon, IonImg } from '@ionic/angular/standalone';

import { PrimaryButtonComponent } from 'src/app/shared/ui/primary-button/primary-button.component';

export type WaitlistCardSubjectKind = 'cliente' | 'invitado';

export interface WaitlistCardModel {
  id: string;
  displayName: string;
  partySize: number;
  subjectKind: WaitlistCardSubjectKind;
  subjectLabel: string;
  waitingLabel: string;
  photoUrl: string;
}

@Component({
  selector: 'app-waitlist-board-card',
  templateUrl: './waitlist-board-card.component.html',
  styleUrl: './waitlist-board-card.component.scss',
  standalone: true,
  imports: [IonIcon, IonImg, PrimaryButtonComponent],
})
export class WaitlistBoardCardComponent {
  @Input() entry!: WaitlistCardModel;
  @Input() isProcessing = false;

  @Output() assignPressed = new EventEmitter<WaitlistCardModel>();

  constructor() {
    addIcons({ peopleOutline, personOutline, restaurantOutline, timeOutline });
  }

  onAssignClicked(): void {
    if (this.isProcessing) return;
    this.assignPressed.emit(this.entry);
  }
}
