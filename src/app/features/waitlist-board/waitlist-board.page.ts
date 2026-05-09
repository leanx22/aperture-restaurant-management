import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IonContent, IonIcon, IonModal, ViewWillEnter } from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { closeOutline, peopleOutline, personOutline, refreshOutline, restaurantOutline, timeOutline } from 'ionicons/icons';

import { BrandBackHeaderComponent } from 'src/app/shared/ui/brand-back-header/brand-back-header.component';
import { UiFeedbackProcess } from 'src/app/services/ui-feedback-process/ui-feedback-process';
import { WaitlistService } from 'src/app/services/waitlist/waitlist-service';
import { WaitlistEntry } from 'src/app/services/waitlist/WaitlistTypes';
import { SupaStorageService } from 'src/app/services/supabase/storage/supa-storage-service';
import { Table, TableService, TableType } from 'src/app/services/supabase/table-management/table-service';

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

interface AvailableTableOption {
  id: number;
  capacity: number;
  typeLabel: string;
}

const CLIENT_PHOTO_BUCKET = 'profile-photos';
const GUEST_PHOTO_BUCKET = 'guest-profiles';

const TABLE_TYPE_LABELS: Record<TableType, string> = {
  standard: 'Estándar',
  vip: 'VIP',
  low_movility: 'Movilidad reducida',
};

@Component({
  selector: 'app-waitlist-board',
  templateUrl: './waitlist-board.page.html',
  styleUrls: ['./waitlist-board.page.scss'],
  standalone: true,
  imports: [CommonModule, IonContent, IonIcon, IonModal, BrandBackHeaderComponent],
})
export class WaitlistBoardPage implements ViewWillEnter {
  private waitlistService = inject(WaitlistService);
  private storageService = inject(SupaStorageService);
  private tableService = inject(TableService);
  private feedback = inject(UiFeedbackProcess);

  protected entries: DisplayEntry[] = [];
  protected isLoading = true;

  protected isAssignModalOpen = false;
  protected selectedEntry: DisplayEntry | null = null;
  protected availableTables: AvailableTableOption[] = [];
  protected isLoadingTables = false;
  protected isAssigning = false;

  constructor() {
    addIcons({ closeOutline, peopleOutline, personOutline, refreshOutline, restaurantOutline, timeOutline });
  }

  async ionViewWillEnter() {
    await this.loadEntries();
  }

  protected async refresh(): Promise<void> {
    await this.loadEntries();
  }

  protected async onAssignPressed(entry: DisplayEntry): Promise<void> {
    this.selectedEntry = entry;
    this.isAssignModalOpen = true;
    await this.loadAvailableTables(entry.partySize);
  }

  protected onCloseAssignModal(): void {
    if (this.isAssigning) return;
    this.isAssignModalOpen = false;
    this.selectedEntry = null;
    this.availableTables = [];
  }

  protected async onTablePicked(option: AvailableTableOption): Promise<void> {
    if (!this.selectedEntry || this.isAssigning) return;

    this.isAssigning = true;
    await this.feedback.openModal();

    const result = await this.waitlistService.assignTable(this.selectedEntry.id, option.id);

    await this.feedback.closeModal();
    this.isAssigning = false;

    if (!result.success) {
      await this.feedback.notifyError(result.message ?? 'No pudimos asignar la mesa.');
      // Recargar mesas porque la lista local quedo desactualizada (otra metre, race, etc.).
      if (this.selectedEntry) {
        await this.loadAvailableTables(this.selectedEntry.partySize);
      }
      return;
    }

    await this.feedback.notifySucess(`Mesa ${option.id} asignada a ${this.selectedEntry.displayName}.`);
    this.isAssignModalOpen = false;
    this.selectedEntry = null;
    this.availableTables = [];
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

  private async loadAvailableTables(minCapacity: number): Promise<void> {
    this.isLoadingTables = true;
    const result = await this.tableService.getAllAvailableTables();
    this.isLoadingTables = false;

    if (!result.success || !result.data) {
      this.availableTables = [];
      await this.feedback.notifyError('No pudimos traer las mesas disponibles.');
      return;
    }

    this.availableTables = result.data
      .filter((table) => table.capacity >= minCapacity)
      .sort((a, b) => a.capacity - b.capacity)
      .map((table) => ({
        id: table.id,
        capacity: table.capacity,
        typeLabel: TABLE_TYPE_LABELS[table.table_type] ?? table.table_type,
      }));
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
