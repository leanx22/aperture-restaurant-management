import { Component, inject, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute } from '@angular/router';
import { IonContent, IonIcon, IonSegment, IonSegmentButton, IonLabel, ViewWillEnter } from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { refreshOutline, restaurantOutline, wineOutline } from 'ionicons/icons';
import { Subscription } from 'rxjs';

import { NotificationService } from 'src/app/services/notifications/notification-service';
import {
  OrderService,
  SectorActiveStatus,
  SectorNextStatus,
  SectorOrder,
} from 'src/app/services/order/order-service';
import { UiFeedbackProcess } from 'src/app/services/ui-feedback-process/ui-feedback-process';

import { BrandBackHeaderComponent } from 'src/app/shared/ui/brand-back-header/brand-back-header.component';
import {
  SectorOrderCardComponent,
  SectorOrderCardModel,
} from 'src/app/shared/ui/sector-order-card/sector-order-card.component';
import { RefreshIconButtonComponent } from 'src/app/shared/ui/refresh-icon-button/refresh-icon-button.component';

export type Sector = 'kitchen' | 'bar';
type SegmentValue = 'pending' | 'in_progress';

interface SectorConfig {
  title: string;
  eyebrow: string;
  emptyPendingTitle: string;
  emptyInProgressTitle: string;
  emptyText: string;
  notificationKind: string;
  backRoute: string;
  headerIcon: 'restaurant-outline' | 'wine-outline';
}

const CONFIG: Record<Sector, SectorConfig> = {
  kitchen: {
    title: 'Cocina',
    eyebrow: 'Cocina · Pedidos',
    emptyPendingTitle: 'Sin pedidos pendientes',
    emptyInProgressTitle: 'Sin pedidos en preparación',
    emptyText: 'Cuando el mozo confirme un pedido con platos va a aparecer acá.',
    notificationKind: 'order_accepted_kitchen',
    backRoute: '/cocinero',
    headerIcon: 'restaurant-outline',
  },
  bar: {
    title: 'Bar',
    eyebrow: 'Bar · Pedidos',
    emptyPendingTitle: 'Sin pedidos pendientes',
    emptyInProgressTitle: 'Sin pedidos en preparación',
    emptyText: 'Cuando el mozo confirme un pedido con bebidas va a aparecer acá.',
    notificationKind: 'order_accepted_bar',
    backRoute: '/cantinero',
    headerIcon: 'wine-outline',
  },
};

@Component({
  selector: 'app-sector-orders',
  templateUrl: './sector-orders.page.html',
  styleUrl: './sector-orders.page.scss',
  standalone: true,
  imports: [
    CommonModule,
    IonContent,
    IonIcon,
    IonSegment,
    IonSegmentButton,
    IonLabel,
    BrandBackHeaderComponent,
    SectorOrderCardComponent,
    RefreshIconButtonComponent,
  ],

})
export class SectorOrdersPage implements ViewWillEnter, OnDestroy {
  private route = inject(ActivatedRoute);
  private orderService = inject(OrderService);
  private feedback = inject(UiFeedbackProcess);
  private notificationService = inject(NotificationService);

  protected sector: Sector = 'kitchen';
  protected config: SectorConfig = CONFIG.kitchen;

  protected isLoading = true;
  protected isRefreshing = false;
  protected processingId: string | null = null;

  // Cards de ambos tabs precalculadas. visibleCards() filtra por segment activo.
  protected pendingCards: SectorOrderCardModel[] = [];
  protected inProgressCards: SectorOrderCardModel[] = [];

  protected segment: SegmentValue = 'pending';
  protected currentIndex = 0;

  private rawById = new Map<string, SectorOrder>();
  private notificationSub: Subscription | null = null;

  constructor() {
    addIcons({ refreshOutline, restaurantOutline, wineOutline });

    const sector = (this.route.snapshot.data['sector'] as Sector | undefined) ?? 'kitchen';
    this.sector = sector;
    this.config = CONFIG[sector];
  }

  async ionViewWillEnter() {
    await this.loadOrders();

    this.notificationSub?.unsubscribe();
    this.notificationSub = this.notificationService.notificationData$.subscribe(({ kind }) => {
      if (kind === this.config.notificationKind) {
        this.loadOrders();
      }
    });
  }

  ngOnDestroy(): void {
    this.notificationSub?.unsubscribe();
  }

  protected get visibleCards(): SectorOrderCardModel[] {
    return this.segment === 'pending' ? this.pendingCards : this.inProgressCards;
  }

  protected get emptyTitle(): string {
    return this.segment === 'pending'
      ? this.config.emptyPendingTitle
      : this.config.emptyInProgressTitle;
  }

  protected onSegmentChanged(value: string | number | undefined): void {
    if (value === 'pending' || value === 'in_progress') {
      this.segment = value;
      this.currentIndex = 0;
    }
  }

  protected onScroll(event: Event): void {
    const container = event.target as HTMLElement;
    const slideHeight = container.clientHeight;
    if (slideHeight === 0) return;
    this.currentIndex = Math.round(container.scrollTop / slideHeight);
  }

  protected async onRefreshPressed(): Promise<void> {
    if (this.isRefreshing) return;
    this.isRefreshing = true;
    await this.loadOrders();
    this.isRefreshing = false;
  }

  protected async onAdvancePressed(card: SectorOrderCardModel): Promise<void> {
    if (this.processingId) return;

    const raw = this.rawById.get(card.id);
    if (!raw) return;

    const current = raw.status as SectorActiveStatus;
    const next: SectorNextStatus = current === 'pending' ? 'in_progress' : 'ready';

    this.processingId = card.id;
    await this.feedback.openModal();

    // notifyError / notifySucess ya hacen closeModal internamente. Dejamos que
    // ellos cierren el overlay para no doblar la operación. El finally garantiza
    // que processingId se libere aunque advance{Kitchen,Bar}Status lance.
    try {
      const result =
        this.sector === 'kitchen'
          ? await this.orderService.advanceKitchenStatus(raw.id, current, next)
          : await this.orderService.advanceBarStatus(raw.id, current, next);

      if (!result.success) {
        await this.feedback.notifyError(result.error ?? 'No pudimos actualizar el pedido.');
        await this.loadOrders();
        return;
      }

      // pending → in_progress: la card sale del tab "Pendientes" y aparece en "En curso".
      // in_progress → ready: queda fuera del filtro pending|in_progress y desaparece.
      const verb = next === 'in_progress' ? 'En preparación' : 'Listo';
      await this.feedback.notifySucess(`Mesa ${card.tableLabel} · ${verb}.`);
      await this.loadOrders();
    } catch (error) {
      console.error('No pudimos actualizar el pedido:', error);
      await this.feedback.notifyError('No pudimos actualizar el pedido. Probá de nuevo.');
    } finally {
      this.processingId = null;
    }
  }

  private async loadOrders(): Promise<void> {
    this.isLoading = true;
    await this.feedback.openModal();

    try {
      const result =
        this.sector === 'kitchen'
          ? await this.orderService.getKitchenOrders()
          : await this.orderService.getBarOrders();

      if (!result.success) {
        this.pendingCards = [];
        this.inProgressCards = [];
        this.rawById.clear();
        await this.feedback.notifyError('No pudimos cargar los pedidos.');
        return;
      }

      const now = Date.now();
      this.rawById = new Map(result.data.map((o) => [o.id, o]));

      this.pendingCards = result.data
        .filter((o) => o.status === 'pending')
        .map((o) => this.toCardModel(o, now));
      this.inProgressCards = result.data
        .filter((o) => o.status === 'in_progress')
        .map((o) => this.toCardModel(o, now));

      // Reset del índice por si el segment activo se quedó sin cards.
      this.currentIndex = Math.min(this.currentIndex, Math.max(this.visibleCards.length - 1, 0));
    } finally {
      await this.feedback.closeModal();
      this.isLoading = false;
    }
  }

  private toCardModel(order: SectorOrder, now: number): SectorOrderCardModel {
    const acceptedMs = order.accepted_at ? new Date(order.accepted_at).getTime() : now;
    const minutes = Math.max(0, Math.round((now - acceptedMs) / 60000));
    // Los items del sector se preparan en paralelo, no en secuencia. El tiempo
    // estimado total es el max, no la suma (mismo criterio que el trigger SQL
    // recompute_order_totals sobre orders.estimated_minutes).
    const maxPrepMinutes = order.items.reduce(
      (max, it) => Math.max(max, it.elaboration_time ?? 0),
      0,
    );
    return {
      id: order.id,
      tableLabel: order.table_id?.toString() ?? '?',
      tablePhotoUrl: order.table_photo_url,
      elapsedLabel: this.formatElapsedLabel(minutes, order.accepted_at),
      totalPrepTimeLabel: this.formatTime(maxPrepMinutes),
      status: order.status as 'pending' | 'in_progress',
      items: order.items.map((it) => ({
        name: it.name,
        qty: it.qty,
        imageUrl: it.image_url,
        elaborationTimeLabel: this.formatTime(it.elaboration_time),
      })),
    };
  }

  private formatTime(minutes: number): string {
    if (!minutes || minutes <= 0) return 'A la vista';
    if (minutes < 60) return `${minutes} min`;
    const hours = Math.floor(minutes / 60);
    const rest = minutes % 60;
    return rest === 0 ? `${hours} h` : `${hours} h ${rest} min`;
  }

  private formatElapsedLabel(minutes: number, acceptedAt: string | null): string {
    if (!acceptedAt) return this.formatElapsed(minutes);

    const date = new Date(acceptedAt);
    const hh = date.getHours().toString().padStart(2, '0');
    const mm = date.getMinutes().toString().padStart(2, '0');

    const today = new Date();
    const isToday =
      date.getFullYear() === today.getFullYear() &&
      date.getMonth() === today.getMonth() &&
      date.getDate() === today.getDate();

    // Solo mostramos el elapsed (hace X min/h) cuando el pedido es de hoy: para
    // pedidos de otros dias el dato deja de ser util operativamente y aparece
    // como ruido (ej. "hace 42 h"). En esos casos solo dejamos fecha + hh:mm.
    if (isToday) {
      return `Hoy ${hh}:${mm} · ${this.formatElapsed(minutes)}`;
    }

    const dd = date.getDate().toString().padStart(2, '0');
    const mn = (date.getMonth() + 1).toString().padStart(2, '0');
    return `${dd}/${mn} ${hh}:${mm}`;
  }

  private formatElapsed(minutes: number): string {
    if (minutes <= 0) return 'recién';
    if (minutes < 60) return `hace ${minutes} min`;
    const hours = Math.floor(minutes / 60);
    const rest = minutes % 60;
    if (rest === 0) return `hace ${hours} h`;
    return `hace ${hours} h ${rest} min`;
  }
}
