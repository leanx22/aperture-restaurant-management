import { Component, computed, effect, ElementRef, inject, OnDestroy, signal, viewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { IonContent, IonIcon, IonModal, ViewWillEnter } from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { bagHandleOutline, paperPlaneOutline, restaurantOutline, timeOutline, wineOutline } from 'ionicons/icons';
import { Subscription } from 'rxjs';

import { BrandBackHeaderComponent } from 'src/app/shared/ui/brand-back-header/brand-back-header.component';
import { PrimaryButtonComponent } from 'src/app/shared/ui/primary-button/primary-button.component';
import { SecondaryButtonComponent } from 'src/app/shared/ui/secondary-button/secondary-button.component';
import { OrderService, Order, OrderItem, OrderStatus, SectorStatus } from 'src/app/services/order/order-service';
import { DiningSessionService } from 'src/app/services/dining-session/dining-session-service';
import { SupaAuthService } from 'src/app/services/auth/supa-auth-service';
import { NotificationService } from 'src/app/services/notifications/notification-service';
import { UiFeedbackProcess } from 'src/app/services/ui-feedback-process/ui-feedback-process';
import { QtyStepperComponent } from '../client-menu/components/qty-stepper/qty-stepper.component';

const CARDS_PER_VIEW = 3;
const CARD_GAP_PX = 12;

@Component({
  selector: 'app-client-order',
  templateUrl: './client-order.page.html',
  styleUrls: ['./client-order.page.scss'],
  standalone: true,
  imports: [
    CommonModule,
    IonContent,
    IonIcon,
    IonModal,
    BrandBackHeaderComponent,
    PrimaryButtonComponent,
    SecondaryButtonComponent,
    QtyStepperComponent,
  ],
})
export class ClientOrderPage implements ViewWillEnter, OnDestroy {
  private orderService = inject(OrderService);
  private diningSessionService = inject(DiningSessionService);
  private auth = inject(SupaAuthService);
  private feedback = inject(UiFeedbackProcess);
  private notificationService = inject(NotificationService);
  private router = inject(Router);

  private notificationSub: Subscription | null = null;

  protected isLoading = signal(true);
  protected draft = signal<Order | null>(null);
  protected isConfirmOpen = signal(false);
  protected isSending = signal(false);
  protected updatingItemId = signal<string | null>(null);
  protected isReverting = signal(false);
  protected isAcknowledging = signal(false);

  protected items = computed(() => this.draft()?.items ?? []);
  protected isEmpty = computed(() => this.items().length === 0);
  protected totalAmount = computed(() => this.draft()?.total_amount ?? 0);
  protected estimatedMinutes = computed(() => this.draft()?.estimated_minutes ?? 0);

  // Read-only cuando el pedido ya fue enviado (o más adelante: aceptado, en
  // preparación, etc.). PDF P12: rescan del QR de mesa muestra estado del pedido.
  protected isReadOnly = computed(() => {
    const status = this.draft()?.status;
    return !!status && status !== 'draft';
  });
  protected isRejected = computed(() => this.draft()?.status === 'rejected');
  protected isDelivered = computed(() => this.draft()?.status === 'delivered');
  // Espeja la mapping de cliente.page.resolveScanDestination: los estados que
  // el rescan del QR enruta al hub deben volver al hub al apretar atrás. Los
  // demás (sent / rejected / delivered) llegaron directo desde /cliente y
  // vuelven ahí. Draft conserva el camino al menú para seguir editando.
  protected backRoute = computed(() => {
    const status = this.draft()?.status;
    if (!status || status === 'draft') return '/cliente/menu';
    if (
      status === 'accepted' ||
      status === 'in_progress' ||
      status === 'ready' ||
      status === 'acknowledged'
    ) {
      return '/cliente/hub';
    }
    return '/cliente';
  });
  protected statusLabel = computed(() => this.labelFor(this.draft()?.status));
  protected statusDetail = computed(() => this.detailFor(this.draft()?.status));

  // Banner por sectores: solo durante accepted/in_progress/ready, cuando cocina
  // y/o bar tienen un status que mostrar. Para los otros estados (sent, rejected,
  // delivered) seguimos con el statusDetail genérico.
  protected showSectors = computed(() => {
    const status = this.draft()?.status;
    if (status !== 'accepted' && status !== 'in_progress' && status !== 'ready') return false;
    return !!this.draft()?.kitchen_status || !!this.draft()?.bar_status;
  });
  protected kitchenStatus = computed<SectorStatus>(() => this.draft()?.kitchen_status ?? null);
  protected barStatus = computed<SectorStatus>(() => this.draft()?.bar_status ?? null);

  protected sectorLabel(status: SectorStatus): string {
    switch (status) {
      case 'pending': return 'en cola';
      case 'in_progress': return 'preparando';
      case 'ready': return 'listo';
      default: return '';
    }
  }

  private listRef = viewChild<ElementRef<HTMLUListElement>>('listEl');

  constructor() {
    addIcons({ bagHandleOutline, paperPlaneOutline, restaurantOutline, timeOutline, wineOutline });
    effect((onCleanup) => {
      const ref = this.listRef();
      if (!ref) return;
      const el = ref.nativeElement;
      const observer = new ResizeObserver(() => this.updateCardHeight(el));
      observer.observe(el);
      this.updateCardHeight(el);
      onCleanup(() => observer.disconnect());
    });
  }

  private updateCardHeight(el: HTMLElement): void {
    const h = el.clientHeight;
    if (h <= 0) return;
    const style = getComputedStyle(el);
    const pt = parseFloat(style.paddingTop) || 0;
    const pb = parseFloat(style.paddingBottom) || 0;
    const usable = h - pt - pb;
    const cardH = Math.floor((usable - (CARDS_PER_VIEW - 1) * CARD_GAP_PX) / CARDS_PER_VIEW);
    if (cardH > 0) el.style.setProperty('--order-card-h', `${cardH}px`);
  }

  async ionViewWillEnter() {
    this.isConfirmOpen.set(false);
    await this.loadDraft();

    // notify_order_ready (P18) dispara kind='order_ready_client' a roles
    // cliente/invitado. Si el cliente tiene esta pantalla abierta, refrescamos
    // el draft para que el banner muestre "Listo para entregar" sin reabrir.
    // notify_order_delivered (P19) dispara kind='order_delivered' cuando el
    // mozo deja el pedido en la mesa, para que aparezca la CTA "Confirmar
    // recepción" sin refresh manual.
    this.notificationSub?.unsubscribe();
    this.notificationSub = this.notificationService.notificationData$.subscribe(({ kind }) => {
      if (kind === 'order_ready_client' || kind === 'order_delivered') {
        this.loadDraft();
      }
    });
  }

  ngOnDestroy(): void {
    this.notificationSub?.unsubscribe();
  }

  protected subtotalFor(item: OrderItem): number {
    return item.qty * item.unit_price_snapshot;
  }

  protected async onIncrement(item: OrderItem): Promise<void> {
    if (this.updatingItemId() !== null) return;
    this.updatingItemId.set(item.id);
    try {
      const result = await this.orderService.addItem(item.order_id, item.product_id, 1);
      if (!result.success) {
        await this.feedback.notifyError('No pudimos actualizar el pedido. Probá de nuevo.');
        return;
      }
      await this.refreshDraft();
    } finally {
      this.updatingItemId.set(null);
    }
  }

  protected async onDecrement(item: OrderItem): Promise<void> {
    if (this.updatingItemId() !== null) return;
    this.updatingItemId.set(item.id);
    try {
      const result = await this.orderService.updateItemQty(item.id, item.qty - 1);
      if (!result.success) {
        await this.feedback.notifyError('No pudimos actualizar el pedido. Probá de nuevo.');
        return;
      }
      await this.refreshDraft();
    } finally {
      this.updatingItemId.set(null);
    }
  }

  protected onSendPressed(): void {
    if (this.isEmpty() || this.isReadOnly()) return;
    this.isConfirmOpen.set(true);
  }

  protected onCloseConfirm(): void {
    if (this.isSending()) return;
    this.isConfirmOpen.set(false);
  }

  protected async onRevisarPressed(): Promise<void> {
    const order = this.draft();
    if (!order || this.isReverting() || order.status !== 'rejected') return;

    this.isReverting.set(true);
    await this.feedback.openModal();

    try {
      const result = await this.orderService.revertRejectedToDraft(order.id);
      if (!result.success) {
        await this.feedback.notifyError(result.error ?? 'No pudimos reabrir el pedido.');
        return;
      }
      // El UPDATE volvió la order a draft. Releemos el draft hidratado para
      // que la pantalla salga del modo read-only y los steppers vuelvan.
      await this.refreshDraft();
    } finally {
      this.isReverting.set(false);
      await this.feedback.closeModal();
    }
  }

  protected async onConfirmDeliveryPressed(): Promise<void> {
    const order = this.draft();
    if (!order || this.isAcknowledging() || order.status !== 'delivered') return;

    this.isAcknowledging.set(true);
    await this.feedback.openModal();

    try {
      const result = await this.orderService.acknowledgeDelivery(order.id);
      if (!result.success) {
        await this.feedback.notifyError(result.error ?? 'No pudimos confirmar la recepción.');
        return;
      }
      await this.feedback.notifySucess('Recepción confirmada.');
      this.router.navigateByUrl('/cliente');
    } finally {
      this.isAcknowledging.set(false);
      await this.feedback.closeModal();
    }
  }

  protected async onConfirmSend(): Promise<void> {
    const order = this.draft();
    if (!order || this.isSending()) return;

    this.isSending.set(true);
    await this.feedback.openModal();

    try {
      const result = await this.orderService.sendOrder(order.id);
      if (!result.success) {
        await this.feedback.notifyError(result.error ?? 'No pudimos enviar el pedido. Probá de nuevo.');
        return;
      }
      await this.feedback.notifySucess('Pedido enviado al mozo.');
      this.isConfirmOpen.set(false);
      this.router.navigateByUrl('/cliente');
    } finally {
      this.isSending.set(false);
      await this.feedback.closeModal();
    }
  }

  private readonly priceFmt = new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency: 'ARS',
    maximumFractionDigits: 0,
  });

  protected formatPrice(value: number): string {
    return this.priceFmt.format(value);
  }

  protected formatTime(minutes: number): string {
    if (!minutes || minutes <= 0) return 'A la vista';
    if (minutes < 60) return `${minutes} min`;
    const hours = Math.floor(minutes / 60);
    const rest = minutes % 60;
    return rest === 0 ? `${hours} h` : `${hours} h ${rest} min`;
  }

  private labelFor(status: OrderStatus | undefined): string {
    switch (status) {
      case 'sent': return 'Pedido enviado';
      case 'accepted': return 'Pedido aceptado';
      case 'rejected': return 'Pedido rechazado';
      case 'in_progress': return 'En preparación';
      case 'ready': return 'Listo para entregar';
      case 'delivered': return 'Pedido entregado';
      case 'acknowledged': return 'Recepción confirmada';
      case 'closed': return 'Pedido cerrado';
      default: return 'Tu pedido';
    }
  }

  private detailFor(status: OrderStatus | undefined): string {
    switch (status) {
      case 'sent': return 'Esperando que el mozo lo confirme.';
      case 'accepted': return 'El mozo lo confirmó y lo derivó a cocina/bar.';
      case 'rejected': return 'El mozo te pidió que lo revises.';
      case 'in_progress': return 'Cocina y bar están preparando tus productos.';
      case 'ready': return 'Tu pedido está listo, el mozo lo va a llevar a la mesa.';
      case 'delivered': return 'El mozo te lo trajo. Confirmá la recepción para acceder a la encuesta y pedir la cuenta.';
      case 'acknowledged': return 'Escaneá el QR de la mesa para hacer la encuesta o pedir la cuenta.';
      default: return '';
    }
  }

  private async loadDraft(): Promise<void> {
    this.isLoading.set(true);
    await this.feedback.openModal();
    try {
      const sessionId = await this.resolveSessionId();
      if (!sessionId) {
        this.draft.set(null);
        return;
      }
      // Trae cualquier order activo (draft o posterior). El modo read-only se
      // resuelve en isReadOnly() según status.
      const result = await this.orderService.getActiveOrderForSession(sessionId);
      const order = result.success ? result.order : null;

      // P13: si la order viene rechazada, no se muestra como vista de estado.
      // Se auto-revierte a draft y se redirige al menú para que el cliente
      // edite/sume productos directamente. El feedback modal sigue abierto
      // durante el revert para enmascarar el flash de la pantalla del pedido.
      if (order && order.status === 'rejected') {
        const revertResult = await this.orderService.revertRejectedToDraft(order.id);
        if (revertResult.success) {
          await this.router.navigateByUrl('/cliente/menu');
          await this.feedback.notifySucess('El mozo te pidió que revises el pedido. Editalo desde el menú.');
          return;
        }
        // Si el revert falla (red, RLS, etc.) caemos al render normal: la CTA
        // "Revisar mi pedido" actúa como fallback manual.
      }

      this.draft.set(order);
    } finally {
      await this.feedback.closeModal();
      this.isLoading.set(false);
    }
  }

  private async refreshDraft(): Promise<void> {
    const order = this.draft();
    const sessionId = order?.dining_session_id ?? (await this.resolveSessionId());
    if (!sessionId) return;
    // Acá usamos getActiveDraft adrede: refresh sólo aplica a draft (cambios de qty),
    // los estados posteriores son read-only y no se refrescan localmente.
    const result = await this.orderService.getActiveDraft(sessionId);
    this.draft.set(result.success ? result.order : null);
  }

  private async resolveSessionId(): Promise<string | null> {
    const session = await this.auth.getSession();
    const userId = session?.user?.id;
    if (!userId) return null;
    const result = await this.diningSessionService.getActiveSessionForUser(userId);
    return result.success ? result.data?.id ?? null : null;
  }
}
