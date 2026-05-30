import { Component, computed, effect, ElementRef, inject, signal, viewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { IonContent, IonIcon, IonModal, ViewWillEnter } from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { bagHandleOutline, paperPlaneOutline, restaurantOutline, timeOutline } from 'ionicons/icons';

import { BrandBackHeaderComponent } from 'src/app/shared/ui/brand-back-header/brand-back-header.component';
import { PrimaryButtonComponent } from 'src/app/shared/ui/primary-button/primary-button.component';
import { SecondaryButtonComponent } from 'src/app/shared/ui/secondary-button/secondary-button.component';
import { OrderService, Order, OrderItem, OrderStatus } from 'src/app/services/order/order-service';
import { DiningSessionService } from 'src/app/services/dining-session/dining-session-service';
import { SupaAuthService } from 'src/app/services/auth/supa-auth-service';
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
export class ClientOrderPage implements ViewWillEnter {
  private orderService = inject(OrderService);
  private diningSessionService = inject(DiningSessionService);
  private auth = inject(SupaAuthService);
  private feedback = inject(UiFeedbackProcess);
  private router = inject(Router);

  protected isLoading = signal(true);
  protected draft = signal<Order | null>(null);
  protected isConfirmOpen = signal(false);
  protected isSending = signal(false);
  protected updatingItemId = signal<string | null>(null);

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
  protected backRoute = computed(() => this.isReadOnly() ? '/cliente' : '/cliente/menu');
  protected statusLabel = computed(() => this.labelFor(this.draft()?.status));
  protected statusDetail = computed(() => this.detailFor(this.draft()?.status));

  private listRef = viewChild<ElementRef<HTMLUListElement>>('listEl');

  constructor() {
    addIcons({ bagHandleOutline, paperPlaneOutline, restaurantOutline, timeOutline });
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
      case 'delivered': return 'Disfrutalo. Cuando termines, podés pedir la cuenta.';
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
      this.draft.set(result.success ? result.order : null);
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
