import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IonContent, IonIcon, ViewWillEnter } from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { peopleOutline, personOutline, refreshOutline, timeOutline } from 'ionicons/icons';

import { BrandBackHeaderComponent } from 'src/app/shared/ui/brand-back-header/brand-back-header.component';
import { UiFeedbackProcess } from 'src/app/services/ui-feedback-process/ui-feedback-process';
import { WaitlistService } from 'src/app/services/waitlist/waitlist-service';
import { WaitlistEntry } from 'src/app/services/waitlist/WaitlistTypes';
import { SupaStorageService } from 'src/app/services/supabase/storage/supa-storage-service';

type SubjectKind = 'cliente' | 'invitado';

interface DisplayEntry {
  id: string;
  displayName: string;
  partySize: number;
  subjectKind: SubjectKind;
  subjectLabel: string;
  waitingMinutes: number;
  waitingLabel: string;
  photoUrl: string;
}

const CLIENT_PHOTO_BUCKET = 'profile-photos';
const GUEST_PHOTO_BUCKET = 'guest-profiles';

@Component({
  selector: 'app-waitlist-board',
  templateUrl: './waitlist-board.page.html',
  styleUrls: ['./waitlist-board.page.scss'],
  standalone: true,
  imports: [CommonModule, IonContent, IonIcon, BrandBackHeaderComponent],
})
export class WaitlistBoardPage implements ViewWillEnter {
  private waitlistService = inject(WaitlistService);
  private storageService = inject(SupaStorageService);
  private feedback = inject(UiFeedbackProcess);

  protected entries: DisplayEntry[] = [];
  protected isLoading = true;

  constructor() {
    addIcons({ peopleOutline, personOutline, refreshOutline, timeOutline });
  }

  async ionViewWillEnter() {
    await this.loadEntries();
  }

  protected async refresh(): Promise<void> {
    await this.loadEntries();
  }

  private async loadEntries(): Promise<void> {
    this.isLoading = true;
    const result = await this.waitlistService.getActiveWaitlist();

    if (!result.success || !result.data) {
      this.entries = [];
      this.isLoading = false;
      await this.feedback.notifyError('No pudimos cargar la lista de espera.');
      return;
    }

    const now = Date.now();
    this.entries = await Promise.all(result.data.map((entry) => this.decorate(entry, now)));
    this.isLoading = false;
  }

  private async decorate(entry: WaitlistEntry, now: number): Promise<DisplayEntry> {
    const subjectKind: SubjectKind = entry.guest_id ? 'invitado' : 'cliente';
    const minutes = Math.max(0, Math.round((now - new Date(entry.created_at).getTime()) / 60000));

    return {
      id: entry.id,
      displayName: entry.display_name,
      partySize: entry.party_size,
      subjectKind,
      subjectLabel: subjectKind === 'invitado' ? 'Invitado' : 'Cliente registrado',
      waitingMinutes: minutes,
      waitingLabel: this.formatWaitingLabel(minutes),
      photoUrl: await this.resolvePhotoUrl(entry, subjectKind),
    };
  }

  private async resolvePhotoUrl(entry: WaitlistEntry, kind: SubjectKind): Promise<string> {
    if (!entry.photo_path) return '';
    if (entry.photo_path.startsWith('http')) return entry.photo_path;

    const bucket = kind === 'invitado' ? GUEST_PHOTO_BUCKET : CLIENT_PHOTO_BUCKET;
    const result = await this.storageService.getUrlFromPath(bucket, entry.photo_path);
    return result?.data?.publicUrl ?? '';
  }

  private formatWaitingLabel(minutes: number): string {
    if (minutes <= 0) return 'recién llegó';
    if (minutes < 60) return `hace ${minutes} min`;
    const hours = Math.floor(minutes / 60);
    const remaining = minutes % 60;
    if (remaining === 0) return `hace ${hours} h`;
    return `hace ${hours} h ${remaining} min`;
  }
}
