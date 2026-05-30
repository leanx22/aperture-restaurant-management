import { Component, inject, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { IonContent, IonIcon, IonSegment, IonSegmentButton, IonLabel, ViewWillEnter } from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { refreshOutline, restaurantOutline } from 'ionicons/icons';
import { Subscription } from 'rxjs';

import { SupaAuthService } from 'src/app/services/auth/supa-auth-service';
import { NotificationService } from 'src/app/services/notifications/notification-service';
import {
  InProgressOrderSummary,
  OrderItemBrief,
  OrderService,
  PendingOrderSummary,
  SectorStatus,
} from 'src/app/services/order/order-service';
import { SoundService } from 'src/app/services/sound/sound-service';
import { UiFeedbackProcess } from 'src/app/services/ui-feedback-process/ui-feedback-process';

import { SecondaryButtonComponent } from 'src/app/shared/ui/secondary-button/secondary-button.component';
import { RefreshIconButtonComponent } from 'src/app/shared/ui/refresh-icon-button/refresh-icon-button.component';

import {
  IncomingOrderCardComponent,
  IncomingOrderCardModel,
  IncomingOrderCardSector,
} from './components/incoming-order-card/incoming-order-card.component';
import {
  InProgressOrderCardComponent,
  InProgressOrderCardModel,
  InProgressOrderCardSector,
  InProgressOrderStatus,
  SectorChipKey,
} from './components/in-progress-order-card/in-progress-order-card.component';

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
    IonSegment,
    IonSegmentButton,
    IonLabel,
    IncomingOrderCardComponent,
    InProgressOrderCardComponent,
    SecondaryButtonComponent,
    RefreshIconButtonComponent,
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
  protected currentIndex = 0;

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
    await this.feedback.openModal();
    const session = await this.auth.getSession();
    this.currentUserId = session?.user?.id ?? null;

    await Promise.all([this.loadPending(), this.loadInProgress()]);

    this.notificationSub?.unsubscribe();
    this.notificationSub = this.notificationService.notificationData$.subscribe(({ kind }) => {
      // notify_order_sent (P12) → kind='order_sent' a roles=['mozo'].
      // notify_order_ready (P18) → kind='order_ready' al mozo via accepted_by;
      // refresca la pestaña En curso para que la card marque el badge "Listo".
      // notify_bill_requested (P21) y notify_order_paid (P21) → kind='bill_requested'
      // y 'order_paid' al mozo via accepted_by; ambos vuelven a meter la orden en
      // En curso con el badge correspondiente.
      if (kind === 'order_sent') {
        this.loadPending();
      } else if (kind === 'order_ready' || kind === 'bill_requested' || kind === 'order_paid') {
        this.loadInProgress();
      }
    });

    await this.feedback.closeModal();
  }

  ngOnDestroy(): void {
    this.notificationSub?.unsubscribe();
  }

  protected get visibleCount(): number {
    return this.segment === 'pending' ? this.pendingOrders.length : this.inProgressOrders.length;
  }

  protected onScroll(event: Event): void {
    const container = event.target as HTMLElement;
    const slideHeight = container.clientHeight;
    if (slideHeight === 0) return;
    this.currentIndex = Math.round(container.scrollTop / slideHeight);
  }

  protected async onRefreshPressed(): Promise<void> {
    if (this.isRefreshing) return;
    await this.feedback.openModal();
    this.isRefreshing = true;
    await (this.segment === 'pending' ? this.loadPending() : this.loadInProgress());
    this.isRefreshing = false;
    await this.feedback.closeModal();
  }

  protected onSegmentChanged(value: string | number | undefined): void {
    if (value === 'pending' || value === 'in_progress') {
      this.segment = value;
      this.currentIndex = 0;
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

  protected async onAcceptPressed(orderId: string): Promise<void> {
    if (this.processingId) return;

    const card = this.pendingOrders.find((c) => c.id === orderId);
    if (!card) return;

    const kitchenCount = card.sectors.find((s) => s.label === 'Cocina')?.items.length ?? 0;
    const barCount = card.sectors.find((s) => s.label === 'Bar')?.items.length ?? 0;
    const tableLabel = card.tableLabel;

    this.processingId = orderId;
    await this.feedback.openModal();

    // notifyError / notifySucess ya hacen closeModal internamente. Dejamos que
    // ellos cierren el overlay para no doblar la operación. El finally garantiza
    // que processingId se libere aunque acceptOrder lance por red/runtime.
    try {
      const result = await this.orderService.acceptOrder(orderId);

      if (!result.success) {
        await this.feedback.notifyError(result.error ?? 'No pudimos aceptar el pedido.');
        return;
      }

      await this.feedback.notifySucess(`Pedido de mesa ${tableLabel} derivado a ${this.formatSectors(kitchenCount, barCount)}.`);
      // El pedido sale de "pendientes" y entra en "en curso"; refrescamos ambos
      // listados para que el mozo lo vea al cambiar de tab.
      await Promise.all([this.loadPending(), this.loadInProgress()]);
    } catch (error) {
      console.error('No pudimos aceptar el pedido:', error);
      await this.feedback.notifyError('No pudimos aceptar el pedido. Probá de nuevo.');
    } finally {
      this.processingId = null;
    }
  }

  protected async onDeliverPressed(orderId: string): Promise<void> {
    if (this.processingId) return;

    const card = this.inProgressOrders.find((c) => c.id === orderId);
    if (!card) return;

    const tableLabel = card.tableLabel;

    this.processingId = orderId;
    await this.feedback.openModal();

    try {
      const result = await this.orderService.markOrderDelivered(orderId);

      if (!result.success) {
        await this.feedback.notifyError(result.error ?? 'No pudimos marcar el pedido como entregado.');
        return;
      }

      await this.feedback.notifySucess(`Pedido de mesa ${tableLabel} entregado.`);
      // El pedido sale de "En curso" porque getInProgressOrdersForWaiter filtra
      // accepted/in_progress/ready. Recargamos para que el index se reacomode.
      await this.loadInProgress();
    } catch (error) {
      console.error('No pudimos marcar el pedido como entregado:', error);
      await this.feedback.notifyError('No pudimos marcar el pedido como entregado. Probá de nuevo.');
    } finally {
      this.processingId = null;
    }
  }

  protected async onConfirmPaymentPressed(orderId: string): Promise<void> {
    if (this.processingId) return;

    const card = this.inProgressOrders.find((c) => c.id === orderId);
    if (!card) return;

    const tableLabel = card.tableLabel;

    this.processingId = orderId;
    await this.feedback.openModal();

    try {
      const result = await this.orderService.confirmPaymentAndClose(orderId);

      if (!result.success) {
        await this.feedback.notifyError(result.error ?? 'No pudimos confirmar el pago.');
        return;
      }

      await this.feedback.notifySucess(`Pago confirmado. Mesa ${tableLabel} liberada.`);
      // El trigger AFTER UPDATE libera mesa + cierra dining_session. La orden
      // sale de En curso porque pasa a 'closed' y el filtro deja de matchear.
      await this.loadInProgress();
    } catch (error) {
      console.error('No pudimos confirmar el pago:', error);
      await this.feedback.notifyError('No pudimos confirmar el pago. Probá de nuevo.');
    } finally {
      this.processingId = null;
    }
  }

  protected async onRejectPressed(orderId: string): Promise<void> {
    if (this.processingId) return;

    const card = this.pendingOrders.find((c) => c.id === orderId);
    if (!card) return;

    const tableLabel = card.tableLabel;

    this.processingId = orderId;
    await this.feedback.openModal();

    try {
      const result = await this.orderService.rejectOrder(orderId);

      if (!result.success) {
        await this.feedback.notifyError(result.error ?? 'No pudimos rechazar el pedido.');
        return;
      }

      await this.feedback.notifySucess(`Pedido de mesa ${tableLabel} devuelto al cliente.`);
      await this.loadPending();
    } catch (error) {
      console.error('No pudimos rechazar el pedido:', error);
      await this.feedback.notifyError('No pudimos rechazar el pedido. Probá de nuevo.');
    } finally {
      this.processingId = null;
    }
  }

  private formatSectors(kitchenCount: number, barCount: number): string {
    const parts: string[] = [];
    if (kitchenCount > 0) parts.push(`cocina (${kitchenCount})`);
    if (barCount > 0) parts.push(`bar (${barCount})`);
    return parts.length > 0 ? parts.join(' y ') : 'los sectores';
  }

  private async loadPending(): Promise<void> {
    // isLoading arranca en true por default del field; el primer load lo deja
    // en false. Reloads posteriores (accept/reject/push) no lo re-tocan para
    // que el template no oculte la vista en blanco (el feedback modal sólo
    // está abierto durante la API call, no durante el siguiente fetch).
    try {
      const result = await this.orderService.getPendingOrders();
      if (!result.success) {
        this.pendingOrders = [];
        await this.feedback.notifyError('No pudimos cargar los pedidos pendientes.');
        return;
      }
      const now = Date.now();
      this.pendingOrders = result.data.map((o) => this.toIncomingCardModel(o, now));
      this.currentIndex = Math.min(this.currentIndex, Math.max(this.visibleCount - 1, 0));
    } finally {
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
    this.currentIndex = Math.min(this.currentIndex, Math.max(this.visibleCount - 1, 0));
  }

  private toIncomingCardModel(o: PendingOrderSummary, now: number): IncomingOrderCardModel {
    const sentMs = o.sent_at ? new Date(o.sent_at).getTime() : now;
    const minutes = Math.max(0, Math.round((now - sentMs) / 60000));
    return {
      id: o.id,
      tableLabel: o.table_id?.toString() ?? '?',
      tablePhotoUrl: o.table_photo_url,
      sentAtLabel: this.formatElapsedLabel(minutes, o.sent_at),
      estimatedTimeLabel: this.formatTime(o.estimated_minutes),
      totalLabel: this.priceFmt.format(o.total_amount),
      sectors: this.groupItemsForIncoming(o.items),
    };
  }

  private toInProgressCardModel(o: InProgressOrderSummary, now: number): InProgressOrderCardModel {
    const acceptedMs = o.accepted_at ? new Date(o.accepted_at).getTime() : now;
    const minutes = Math.max(0, Math.round((now - acceptedMs) / 60000));
    return {
      id: o.id,
      tableLabel: o.table_id?.toString() ?? '?',
      tablePhotoUrl: o.table_photo_url,
      elapsedLabel: this.formatElapsedLabel(minutes, o.accepted_at),
      totalLabel: this.priceFmt.format(o.total_amount),
      status: o.status as InProgressOrderStatus,
      sectors: this.groupItemsForInProgress(o.items, o.kitchen_status, o.bar_status),
    };
  }

  private groupItemsForIncoming(items: OrderItemBrief[]): IncomingOrderCardSector[] {
    const kitchen = items.filter((i) => i.type === 'dish' || i.type === 'dessert');
    const bar = items.filter((i) => i.type === 'drink');
    const sectors: IncomingOrderCardSector[] = [];
    if (kitchen.length > 0) {
      sectors.push({
        label: 'Cocina',
        icon: 'restaurant-outline',
        items: kitchen.map((i) => ({ name: i.name, qty: i.qty, imageUrl: i.image_url })),
      });
    }
    if (bar.length > 0) {
      sectors.push({
        label: 'Bar',
        icon: 'wine-outline',
        items: bar.map((i) => ({ name: i.name, qty: i.qty, imageUrl: i.image_url })),
      });
    }
    return sectors;
  }

  private groupItemsForInProgress(
    items: OrderItemBrief[],
    kitchenStatus: SectorStatus,
    barStatus: SectorStatus,
  ): InProgressOrderCardSector[] {
    const sectors: InProgressOrderCardSector[] = [];
    if (kitchenStatus) {
      const kitchen = items.filter((i) => i.type === 'dish' || i.type === 'dessert');
      sectors.push({
        label: 'Cocina',
        icon: 'restaurant-outline',
        status: kitchenStatus as SectorChipKey,
        statusLabel: this.sectorStatusLabel(kitchenStatus as SectorChipKey),
        items: kitchen.map((i) => ({ name: i.name, qty: i.qty, imageUrl: i.image_url })),
      });
    }
    if (barStatus) {
      const bar = items.filter((i) => i.type === 'drink');
      sectors.push({
        label: 'Bar',
        icon: 'wine-outline',
        status: barStatus as SectorChipKey,
        statusLabel: this.sectorStatusLabel(barStatus as SectorChipKey),
        items: bar.map((i) => ({ name: i.name, qty: i.qty, imageUrl: i.image_url })),
      });
    }
    return sectors;
  }

  private sectorStatusLabel(status: SectorChipKey): string {
    switch (status) {
      case 'pending': return 'en cola';
      case 'in_progress': return 'preparando';
      case 'ready': return 'listo';
    }
  }

  private formatTime(minutes: number): string {
    if (!minutes || minutes <= 0) return 'A la vista';
    if (minutes < 60) return `${minutes} min`;
    const hours = Math.floor(minutes / 60);
    const rest = minutes % 60;
    return rest === 0 ? `${hours} h` : `${hours} h ${rest} min`;
  }

  private formatElapsedLabel(minutes: number, ref: string | null): string {
    if (!ref) return this.formatElapsed(minutes);

    const date = new Date(ref);
    const hh = date.getHours().toString().padStart(2, '0');
    const mm = date.getMinutes().toString().padStart(2, '0');

    const today = new Date();
    const isToday =
      date.getFullYear() === today.getFullYear() &&
      date.getMonth() === today.getMonth() &&
      date.getDate() === today.getDate();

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
