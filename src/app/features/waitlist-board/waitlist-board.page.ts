import { Component, inject, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IonContent, IonIcon, IonModal, ViewWillEnter } from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { closeOutline, peopleOutline, refreshOutline, restaurantOutline } from 'ionicons/icons';
import { Subscription } from 'rxjs';

import { BrandBackHeaderComponent } from 'src/app/shared/ui/brand-back-header/brand-back-header.component';
import { NotificationService } from 'src/app/services/notifications/notification-service';
import { UiFeedbackProcess } from 'src/app/services/ui-feedback-process/ui-feedback-process';
import { WaitlistService } from 'src/app/services/waitlist/waitlist-service';
import { WaitlistEntry } from 'src/app/services/waitlist/WaitlistTypes';
import { SupaStorageService } from 'src/app/services/supabase/storage/supa-storage-service';
import { TableService, TableType } from 'src/app/services/supabase/table-management/table-service';

import {
  WaitlistBoardCardComponent,
  WaitlistCardModel,
  WaitlistCardSubjectKind,
} from './components/waitlist-board-card/waitlist-board-card.component';
import {
  AvailableTableCardComponent,
  AvailableTableCardModel,
} from './components/available-table-card/available-table-card.component';

const CLIENT_PHOTO_BUCKET = 'profile-photos';
const GUEST_PHOTO_BUCKET = 'guest-profiles';
const TABLE_PHOTO_BUCKET = 'tables-images';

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
  imports: [
    CommonModule,
    IonContent,
    IonIcon,
    IonModal,
    BrandBackHeaderComponent,
    WaitlistBoardCardComponent,
    AvailableTableCardComponent,
  ],
})
export class WaitlistBoardPage implements ViewWillEnter, OnDestroy {
  private waitlistService = inject(WaitlistService);
  private storageService = inject(SupaStorageService);
  private tableService = inject(TableService);
  private feedback = inject(UiFeedbackProcess);
  private notificationService = inject(NotificationService);

  protected entries: WaitlistCardModel[] = [];
  protected isLoading = true;
  protected currentIndex = 0;
  protected processingId: string | null = null;

  private notificationSub: Subscription | null = null;

  protected isAssignModalOpen = false;
  protected selectedEntry: WaitlistCardModel | null = null;
  protected availableTables: AvailableTableCardModel[] = [];
  protected isLoadingTables = false;
  protected isAssigning = false;
  protected tableCurrentIndex = 0;

  constructor() {
    addIcons({ closeOutline, peopleOutline, refreshOutline, restaurantOutline });
  }

  async ionViewWillEnter() {
    this.currentIndex = 0;
    this.processingId = null;
    await this.loadEntries();

    // Si llega una push de nuevo cliente esperando mientras estamos en el tablero,
    // recargamos para que el metre vea la entrada nueva sin tocar refresh manual.
    this.notificationSub?.unsubscribe();
    this.notificationSub = this.notificationService.notificationData$.subscribe(({ kind }) => {
      if (kind === 'waitlist_new') {
        this.loadEntries();
      }
    });
  }

  ngOnDestroy(): void {
    this.notificationSub?.unsubscribe();
  }

  protected async refresh(): Promise<void> {
    await this.loadEntries();
  }

  protected onScroll(event: Event): void {
    this.currentIndex = this.computeScrollIndex(event);
  }

  protected onTableScroll(event: Event): void {
    this.tableCurrentIndex = this.computeScrollIndex(event);
  }

  private computeScrollIndex(event: Event): number {
    const container = event.target as HTMLElement;
    const slideHeight = container.clientHeight;
    if (slideHeight === 0) return 0;
    return Math.round(container.scrollTop / slideHeight);
  }

  protected async onAssignPressed(entry: WaitlistCardModel): Promise<void> {
    this.selectedEntry = entry;
    this.isAssignModalOpen = true;
    this.tableCurrentIndex = 0;
    await this.loadAvailableTables(entry.partySize);
  }

  protected onCloseAssignModal(): void {
    if (this.isAssigning) return;
    this.isAssignModalOpen = false;
    this.selectedEntry = null;
    this.availableTables = [];
    this.tableCurrentIndex = 0;
  }

  protected async onTablePicked(option: AvailableTableCardModel): Promise<void> {
    if (!this.selectedEntry || this.isAssigning) return;

    const target = this.selectedEntry;
    this.isAssigning = true;
    this.processingId = target.id;
    await this.feedback.openModal();

    const result = await this.waitlistService.assignTable(target.id, option.id);

    await this.feedback.closeModal();
    this.isAssigning = false;
    this.processingId = null;

    if (!result.success) {
      await this.feedback.notifyError(result.message ?? 'No pudimos asignar la mesa.');
      if (this.selectedEntry) {
        await this.loadAvailableTables(this.selectedEntry.partySize);
      }
      return;
    }

    await this.feedback.notifySucess(`Mesa ${option.id} asignada a ${target.displayName}.`);
    this.isAssignModalOpen = false;
    this.selectedEntry = null;
    this.availableTables = [];
    await this.loadEntries();
  }

  private async loadEntries(): Promise<void> {
    if (this.isLoading) return; // re-entry guard
    this.isLoading = true;
    await this.feedback.openModal();

    try {
      const result = await this.waitlistService.getActiveWaitlist();
      if (!result.success || !result.data) {
        this.entries = [];
        await this.feedback.notifyError('No pudimos cargar la lista de espera.');
        return;
      }

      const now = Date.now();
      this.entries = await Promise.all(result.data.map((entry) => this.decorate(entry, now)));
      this.currentIndex = Math.min(this.currentIndex, Math.max(this.entries.length - 1, 0));
    } finally {
      await this.feedback.closeModal();
      this.isLoading = false;
    }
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

    const filtered = result.data
      .filter((table) => table.capacity >= minCapacity)
      .sort((a, b) => a.capacity - b.capacity);

    this.availableTables = await Promise.all(
      filtered.map(async (table) => ({
        id: table.id,
        capacity: table.capacity,
        typeKey: table.table_type,
        typeLabel: TABLE_TYPE_LABELS[table.table_type] ?? table.table_type,
        photoUrl: await this.resolveTablePhotoUrl(table.photo),
      })),
    );

    this.tableCurrentIndex = 0;
  }

  private async resolveTablePhotoUrl(photoPath: string | null | undefined): Promise<string> {
    if (!photoPath) return '';
    if (photoPath.startsWith('http')) return photoPath;
    const result = await this.storageService.getUrlFromPath(TABLE_PHOTO_BUCKET, photoPath);
    return result?.data?.publicUrl ?? '';
  }

  private async decorate(entry: WaitlistEntry, now: number): Promise<WaitlistCardModel> {
    const subjectKind: WaitlistCardSubjectKind = entry.guest_id ? 'invitado' : 'cliente';
    const minutes = Math.max(0, Math.round((now - new Date(entry.created_at).getTime()) / 60000));

    return {
      id: entry.id,
      displayName: entry.display_name,
      partySize: entry.party_size,
      subjectKind,
      subjectLabel: subjectKind === 'invitado' ? 'Invitado' : 'Cliente registrado',
      waitingLabel: this.formatWaitingLabel(minutes),
      photoUrl: await this.resolvePhotoUrl(entry, subjectKind),
    };
  }

  private async resolvePhotoUrl(entry: WaitlistEntry, kind: WaitlistCardSubjectKind): Promise<string> {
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
