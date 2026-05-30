import { Component, inject, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { IonContent, IonIcon, IonModal, IonSegment, IonSegmentButton, IonLabel, ViewWillEnter } from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { refreshOutline, restaurantOutline } from 'ionicons/icons';
import { Subscription } from 'rxjs';

import { SupaAuthService } from 'src/app/services/auth/supa-auth-service';
import { NotificationService } from 'src/app/services/notifications/notification-service';
import { InProgressOrderSummary, Order, OrderService, PendingOrderSummary, SectorStatus } from 'src/app/services/order/order-service';
import { SoundService } from 'src/app/services/sound/sound-service';
import { UiFeedbackProcess } from 'src/app/services/ui-feedback-process/ui-feedback-process';

import { SecondaryButtonComponent } from 'src/app/shared/ui/secondary-button/secondary-button.component';

import {
  IncomingOrderCardComponent,
  IncomingOrderCardModel,
} from './components/incoming-order-card/incoming-order-card.component';
import {
  InProgressOrderCardComponent,
  InProgressOrderCardModel,
} from './components/in-progress-order-card/in-progress-order-card.component';
import { OrderDetailModalComponent } from './components/order-detail-modal/order-detail-modal.component';

type MozoSegment = 'pending' | 'in_progress';

@Component({
  selector: 'app-mozo',
  templateUrl: './mozo.page.html',
  styleUrls: ['./mozo.page.scss'],
  standalone: true,
  imports: [
    CommonModule,
    IonContent,
    IonIcon,
    IonModal,
    IonSegment,
    IonSegmentButton,
    IonLabel,
    IncomingOrderCardComponent,
    InProgressOrderCardComponent,
    OrderDetailModalComponent,
    SecondaryButtonComponent,
  ],
})
export class MozoPage implements ViewWillEnter, OnDestroy {
  private auth = inject(SupaAuthService);
  private orderService = inject(OrderService);
  private feedback = inject(UiFeedbackProcess);
  private notificationService = inject(NotificationService);
  private soundService = inject(SoundService);
  private router = inject(Router);

  protected isLoading = true;
  protected isRefreshing = false;
  protected pendingOrders: IncomingOrderCardModel[] = [];
  protected inProgressOrders: InProgressOrderCardModel[] = [];
  protected processingId: string | null = null;
  protected segment: MozoSegment = 'pending';

  protected isDetailOpen = false;
  protected detailOrder: Order | null = null;
  protected detailTableLabel = '';
  protected isLoadingDetail = false;
  protected isActing = false;

  private rawById = new Map<string, PendingOrderSummary>();
  private notificationSub: Subscription | null = null;
  private currentUserId: string | null = null;

  private readonly priceFmt = new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency: 'ARS',
    maximumFractionDigits: 0,
  });

  constructor() {
    addIcons({ refreshOutline, restaurantOutline });
  }

  async ionViewWillEnter() {
    const session = await this.auth.getSession();
    this.currentUserId = session?.user?.id ?? null;

    await Promise.all([this.loadPending(), this.loadInProgress()]);

    this.notificationSub?.unsubscribe();
    this.notificationSub = this.notificationService.notificationData$.subscribe(({ kind }) => {
      // El trigger SQL notify_order_sent dispara kind='order_sent' a roles=['mozo'].
      // Si la app está abierta en /mozo, refrescamos el listado sin tocar nada.
      if (kind === 'order_sent') {
        this.loadPending();
      }
    });
  }

  ngOnDestroy(): void {
    this.notificationSub?.unsubscribe();
  }

  protected async onRefreshPressed(): Promise<void> {
    if (this.isRefreshing) return;
    this.isRefreshing = true;
    await (this.segment === 'pending' ? this.loadPending() : this.loadInProgress());
    this.isRefreshing = false;
  }

  protected onSegmentChanged(value: string | number | undefined): void {
    if (value === 'pending' || value === 'in_progress') {
      this.segment = value;
    }
  }

  protected async onLogoutPressed(): Promise<void> {
    try {
      this.soundService.playShutdownSound();
      await this.feedback.openModal();
      await this.auth.logOut();
      await this.feedback.closeModal();
      this.router.navigate(['/login']);
    } catch (error) {
      console.error('No se pudo cerrar sesion:', error);
      await this.feedback.closeModal();
    }
  }

  protected async onOrderPressed(card: IncomingOrderCardModel): Promise<void> {
    const raw = this.rawById.get(card.id);
    if (!raw) return;

    this.detailTableLabel = raw.table_id?.toString() ?? '?';
    this.isDetailOpen = true;
    this.isLoadingDetail = true;
    this.detailOrder = null;

    const result = await this.orderService.getOrderById(card.id);
    this.isLoadingDetail = false;

    if (!result.success || !result.order) {
      await this.feedback.notifyError('No pudimos cargar el detalle del pedido.');
      this.isDetailOpen = false;
      return;
    }

    if (result.order.status !== 'sent') {
      // Otra sesión del mozo (u otro mozo) ya tomó el pedido entre el listado
      // y el tap. Cerramos el modal y refrescamos para que el listado quede
      // consistente.
      await this.feedback.notifyError('Otro mozo ya procesó este pedido.');
      this.isDetailOpen = false;
      await this.loadPending();
      return;
    }

    this.detailOrder = result.order;
  }

  protected onCloseDetail(): void {
    if (this.isActing) return;
    this.isDetailOpen = false;
    this.detailOrder = null;
    this.detailTableLabel = '';
  }

  protected async onAcceptPressed(): Promise<void> {
    const order = this.detailOrder;
    if (!order || this.isActing) return;

    // Calculamos los sectores antes de aceptar para reflejarlos en el toast.
    // Mantiene paridad con derive_sector_status_on_accept (dish/dessert -> cocina, drink -> bar).
    const kitchenCount = order.items.filter((i) => i.product?.type === 'dish' || i.product?.type === 'dessert').length;
    const barCount = order.items.filter((i) => i.product?.type === 'drink').length;
    const tableLabel = this.detailTableLabel;

    this.isActing = true;
    this.processingId = order.id;
    await this.feedback.openModal();

    const result = await this.orderService.acceptOrder(order.id);

    await this.feedback.closeModal();
    this.isActing = false;
    this.processingId = null;

    if (!result.success) {
      await this.feedback.notifyError(result.error ?? 'No pudimos aceptar el pedido.');
      return;
    }

    await this.feedback.notifySucess(`Pedido de mesa ${tableLabel} derivado a ${this.formatSectors(kitchenCount, barCount)}.`);
    this.isDetailOpen = false;
    this.detailOrder = null;
    this.detailTableLabel = '';
    // El pedido sale de "pendientes" y entra en "en curso", así que refrescamos
    // ambos listados para que el mozo lo vea en la pestaña en curso al cambiar.
    await Promise.all([this.loadPending(), this.loadInProgress()]);
  }

  private formatSectors(kitchenCount: number, barCount: number): string {
    const parts: string[] = [];
    if (kitchenCount > 0) parts.push(`cocina (${kitchenCount})`);
    if (barCount > 0) parts.push(`bar (${barCount})`);
    return parts.length > 0 ? parts.join(' y ') : 'los sectores';
  }

  protected async onRejectPressed(): Promise<void> {
    const order = this.detailOrder;
    if (!order || this.isActing) return;

    this.isActing = true;
    this.processingId = order.id;
    await this.feedback.openModal();

    const result = await this.orderService.rejectOrder(order.id);

    await this.feedback.closeModal();
    this.isActing = false;
    this.processingId = null;

    if (!result.success) {
      await this.feedback.notifyError(result.error ?? 'No pudimos rechazar el pedido.');
      return;
    }

    await this.feedback.notifySucess(`Pedido de mesa ${this.detailTableLabel} devuelto al cliente.`);
    this.isDetailOpen = false;
    this.detailOrder = null;
    this.detailTableLabel = '';
    await this.loadPending();
  }

  private formatPrice(value: number): string {
    return this.priceFmt.format(value);
  }

  private formatTime(minutes: number): string {
    if (!minutes || minutes <= 0) return 'A la vista';
    if (minutes < 60) return `${minutes} min`;
    const hours = Math.floor(minutes / 60);
    const rest = minutes % 60;
    return rest === 0 ? `${hours} h` : `${hours} h ${rest} min`;
  }

  private async loadPending(): Promise<void> {
    this.isLoading = true;
    await this.feedback.openModal();

    try {
      const result = await this.orderService.getPendingOrders();
      if (!result.success) {
        this.pendingOrders = [];
        this.rawById.clear();
        await this.feedback.notifyError('No pudimos cargar los pedidos pendientes.');
        return;
      }

      const now = Date.now();
      this.rawById = new Map(result.data.map((o) => [o.id, o]));
      this.pendingOrders = result.data.map((o) => this.toCardModel(o, now));
    } finally {
      await this.feedback.closeModal();
      this.isLoading = false;
    }
  }

  private async loadInProgress(): Promise<void> {
    if (!this.currentUserId) {
      this.inProgressOrders = [];
      return;
    }
    const result = await this.orderService.getInProgressOrdersForWaiter(this.currentUserId);
    if (!result.success) {
      this.inProgressOrders = [];
      return;
    }
    const now = Date.now();
    this.inProgressOrders = result.data.map((o) => this.toInProgressCardModel(o, now));
  }

  private toCardModel(o: PendingOrderSummary, now: number): IncomingOrderCardModel {
    const sentMs = o.sent_at ? new Date(o.sent_at).getTime() : now;
    const minutes = Math.max(0, Math.round((now - sentMs) / 60000));
    return {
      id: o.id,
      tableLabel: o.table_id?.toString() ?? '?',
      totalLabel: this.formatPrice(o.total_amount),
      estimatedLabel: this.formatTime(o.estimated_minutes),
      itemCountLabel: `${o.item_count} ${o.item_count === 1 ? 'producto' : 'productos'}`,
      waitingLabel: this.formatWaitingLabel(minutes),
    };
  }

  private toInProgressCardModel(o: InProgressOrderSummary, now: number): InProgressOrderCardModel {
    const acceptedMs = o.accepted_at ? new Date(o.accepted_at).getTime() : now;
    const minutes = Math.max(0, Math.round((now - acceptedMs) / 60000));
    return {
      id: o.id,
      tableLabel: o.table_id?.toString() ?? '?',
      totalLabel: this.formatPrice(o.total_amount),
      itemCountLabel: `${o.item_count} ${o.item_count === 1 ? 'producto' : 'productos'}`,
      elapsedLabel: this.formatElapsedLabel(minutes),
      kitchen: this.sectorChip(o.kitchen_status),
      bar: this.sectorChip(o.bar_status),
    };
  }

  private sectorChip(status: SectorStatus): 'pending' | 'in_progress' | 'ready' | null {
    return status ?? null;
  }

  private formatWaitingLabel(minutes: number): string {
    if (minutes <= 0) return 'recién enviado';
    if (minutes < 60) return `hace ${minutes} min`;
    const hours = Math.floor(minutes / 60);
    const remaining = minutes % 60;
    if (remaining === 0) return `hace ${hours} h`;
    return `hace ${hours} h ${remaining} min`;
  }

  private formatElapsedLabel(minutes: number): string {
    if (minutes <= 0) return 'recién aceptado';
    if (minutes < 60) return `hace ${minutes} min`;
    const hours = Math.floor(minutes / 60);
    const remaining = minutes % 60;
    if (remaining === 0) return `hace ${hours} h`;
    return `hace ${hours} h ${remaining} min`;
  }
}
