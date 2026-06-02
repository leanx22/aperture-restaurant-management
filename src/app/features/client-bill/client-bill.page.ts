import { Component, computed, inject, OnDestroy, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { IonContent, IonIcon, ViewWillEnter } from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import {
  cardOutline,
  cashOutline,
  checkmarkCircleOutline,
  pricetagOutline,
  qrCodeOutline,
  receiptOutline,
  restaurantOutline,
  timeOutline,
} from 'ionicons/icons';
import { Subscription } from 'rxjs';

import { BrandBackHeaderComponent } from 'src/app/shared/ui/brand-back-header/brand-back-header.component';
import { PrimaryButtonComponent } from 'src/app/shared/ui/primary-button/primary-button.component';
import { SecondaryButtonComponent } from 'src/app/shared/ui/secondary-button/secondary-button.component';

import { SupaAuthService } from 'src/app/services/auth/supa-auth-service';
import { DiningSessionService } from 'src/app/services/dining-session/dining-session-service';
import { NotificationService } from 'src/app/services/notifications/notification-service';
import { computeDiscountPctFromGames, Order, OrderItem, OrderService, TipPct } from 'src/app/services/order/order-service';
import { QRManager } from 'src/app/services/qr-manager/qrmanager';
import { parseAppQRPayload } from 'src/app/services/qr-manager/QRPayloads';
import { UiFeedbackProcess } from 'src/app/services/ui-feedback-process/ui-feedback-process';

type BillStage = 'viewing' | 'tipping' | 'confirming' | 'waiting_close';

@Component({
  selector: 'app-client-bill',
  templateUrl: './client-bill.page.html',
  styleUrls: ['./client-bill.page.scss'],
  standalone: true,
  imports: [
    CommonModule,
    IonContent,
    IonIcon,
    BrandBackHeaderComponent,
    PrimaryButtonComponent,
    SecondaryButtonComponent,
  ],
})
export class ClientBillPage implements ViewWillEnter, OnDestroy {
  private auth = inject(SupaAuthService);
  private diningSessionService = inject(DiningSessionService);
  private orderService = inject(OrderService);
  private qr = inject(QRManager);
  private feedback = inject(UiFeedbackProcess);
  private notificationService = inject(NotificationService);
  private router = inject(Router);

  protected order = signal<Order | null>(null);
  protected isLoading = signal(true);
  protected isProcessing = signal(false);

  protected stage = computed<BillStage>(() => {
    const o = this.order();
    if (!o) return 'viewing';
    switch (o.status) {
      case 'acknowledged':
        return 'viewing';
      case 'bill_requested':
        return o.tip_pct === null || o.tip_pct === undefined ? 'tipping' : 'confirming';
      case 'paid':
        return 'waiting_close';
      default:
        // closed o estados previos a acknowledged caen acá; el ionViewWillEnter
        // ya redirige fuera para estos casos.
        return 'viewing';
    }
  });

  protected subtotal = computed(() => Number(this.order()?.total_amount ?? 0));
  // P15: `orders.discount` es un jsonb con [{game, status}, …]. El helper
  // cuenta wins y mapea 1→10/2→15/3→20. Si la columna llega null o array
  // vacío (cliente no jugó), el porcentaje es 0 y los rows de descuento
  // se ocultan en la UI.
  protected discountPct = computed(() => computeDiscountPctFromGames(this.order()?.discount ?? null));
  protected discountAmount = computed(() => this.subtotal() * (this.discountPct() / 100));
  protected netAmount = computed(() => this.subtotal() - this.discountAmount());
  protected tipPct = computed<TipPct | null>(() => (this.order()?.tip_pct ?? null) as TipPct | null);
  protected tipAmount = computed(() => this.netAmount() * ((this.tipPct() ?? 0) / 100));
  protected finalTotal = computed(() => this.netAmount() + this.tipAmount());

  protected items = computed<OrderItem[]>(() => this.order()?.items ?? []);
  protected backRoute = computed(() => (this.stage() === 'viewing' ? '/cliente/hub' : null));

  private notificationSub: Subscription | null = null;
  private readonly priceFmt = new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency: 'ARS',
    maximumFractionDigits: 0,
  });

  constructor() {
    addIcons({
      cardOutline,
      cashOutline,
      checkmarkCircleOutline,
      pricetagOutline,
      qrCodeOutline,
      receiptOutline,
      restaurantOutline,
      timeOutline,
    });
  }

  async ionViewWillEnter(): Promise<void> {
    await this.loadOrder();

    this.notificationSub?.unsubscribe();
    this.notificationSub = this.notificationService.notificationData$.subscribe(({ kind }) => {
      if (kind === 'order_closed') {
        this.onOrderClosed();
      }
    });
  }

  ngOnDestroy(): void {
    this.notificationSub?.unsubscribe();
  }

  protected formatPrice(value: number): string {
    return this.priceFmt.format(value);
  }

  protected subtotalFor(item: OrderItem): number {
    return item.qty * item.unit_price_snapshot;
  }

  protected async onRequestBillPressed(): Promise<void> {
    const o = this.order();
    if (!o || this.isProcessing() || o.status !== 'acknowledged') return;

    this.isProcessing.set(true);
    await this.feedback.openModal();
    try {
      const result = await this.orderService.requestBill(o.id);
      if (!result.success) {
        await this.feedback.notifyError(result.error ?? 'No pudimos pedir la cuenta.');
        return;
      }
      await this.feedback.notifySucess('Pediste la cuenta. Escaneá un QR de propina.');
      await this.refreshOrder();
    } catch (error) {
      console.error('No pudimos pedir la cuenta:', error);
      await this.feedback.notifyError('No pudimos pedir la cuenta. Probá de nuevo.');
    } finally {
      this.isProcessing.set(false);
    }
  }

  protected async onScanTipPressed(): Promise<void> {
    const o = this.order();
    if (!o || this.isProcessing() || o.status !== 'bill_requested') return;

    const text = await this.qr.scanQR();
    const payload = parseAppQRPayload(text);
    if (!payload) {
      await this.feedback.notifyError('No pudimos leer el QR. Intentalo de nuevo.');
      return;
    }
    if (payload.type !== 'tip') {
      await this.feedback.notifyError('Ese no es un QR de propina.');
      return;
    }

    this.isProcessing.set(true);
    await this.feedback.openModal();
    try {
      const result = await this.orderService.setTip(o.id, payload.pct);
      if (!result.success) {
        await this.feedback.notifyError(result.error ?? 'No pudimos registrar la propina.');
        return;
      }
      await this.feedback.notifySucess(`Propina ${payload.pct}% registrada.`);
      await this.refreshOrder();
    } catch (error) {
      console.error('No pudimos registrar la propina:', error);
      await this.feedback.notifyError('No pudimos registrar la propina. Probá de nuevo.');
    } finally {
      this.isProcessing.set(false);
    }
  }

  protected async onPayPressed(): Promise<void> {
    const o = this.order();
    if (!o || this.isProcessing() || o.status !== 'bill_requested' || o.tip_pct === null) return;

    this.isProcessing.set(true);
    await this.feedback.openModal();
    try {
      const result = await this.orderService.markPaid(o.id);
      if (!result.success) {
        await this.feedback.notifyError(result.error ?? 'No pudimos registrar el pago.');
        return;
      }
      await this.feedback.notifySucess('Pago registrado. Esperando confirmación del mozo.');
      await this.refreshOrder();
    } catch (error) {
      console.error('No pudimos registrar el pago:', error);
      await this.feedback.notifyError('No pudimos registrar el pago. Probá de nuevo.');
    } finally {
      this.isProcessing.set(false);
    }
  }

  protected onBackToHubPressed(): void {
    this.router.navigateByUrl('/cliente');
  }

  private async loadOrder(): Promise<void> {
    this.isLoading.set(true);
    await this.feedback.openModal();
    try {
      const sessionId = await this.resolveSessionId();
      if (!sessionId) {
        await this.router.navigateByUrl('/cliente');
        return;
      }
      const result = await this.orderService.getActiveOrderForSession(sessionId);
      const order = result.success ? result.order : null;

      // Sin pedido activo (sesión sin order o ya cerrada): volvemos al cliente
      // donde la home decide qué mostrar según waitlist/session.
      if (!order) {
        await this.router.navigateByUrl('/cliente');
        return;
      }

      // Estados previos a acknowledged no entran a /cliente/cuenta. Si llegan
      // por deep-link / rescan inconsistente, redirigimos al hub o al pedido.
      if (
        order.status !== 'acknowledged' &&
        order.status !== 'bill_requested' &&
        order.status !== 'paid'
      ) {
        await this.router.navigateByUrl(
          order.status === 'closed' ? '/cliente' : '/cliente/hub',
        );
        return;
      }

      this.order.set(order);
    } finally {
      await this.feedback.closeModal();
      this.isLoading.set(false);
    }
  }

  private async refreshOrder(): Promise<void> {
    const sessionId = this.order()?.dining_session_id ?? (await this.resolveSessionId());
    if (!sessionId) return;
    const result = await this.orderService.getActiveOrderForSession(sessionId);
    this.order.set(result.success ? result.order : null);
  }

  private async onOrderClosed(): Promise<void> {
    await this.feedback.toastMessage('¡Gracias por venir!', 'success', 4000);
    await this.router.navigateByUrl('/cliente');
  }

  private async resolveSessionId(): Promise<string | null> {
    const session = await this.auth.getSession();
    const userId = session?.user?.id;
    if (!userId) return null;
    const result = await this.diningSessionService.getActiveSessionForUser(userId);
    return result.success ? result.data?.id ?? null : null;
  }
}
