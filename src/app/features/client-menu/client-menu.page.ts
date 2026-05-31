import { Component, computed, effect, ElementRef, inject, signal, viewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { IonContent, IonIcon, ViewWillEnter } from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { bagHandleOutline, chevronForwardOutline, imageOutline, refreshOutline, restaurantOutline, timeOutline } from 'ionicons/icons';

const CARDS_PER_VIEW = 3;
const CARD_GAP_PX = 12;

import { BrandBackHeaderComponent } from 'src/app/shared/ui/brand-back-header/brand-back-header.component';
import { MenuProduct, ProductService, ProductType } from 'src/app/services/products/product-service';
import { UiFeedbackProcess } from 'src/app/services/ui-feedback-process/ui-feedback-process';
import { OrderService, Order } from 'src/app/services/order/order-service';
import { SupaAuthService } from 'src/app/services/auth/supa-auth-service';
import { DiningSessionService } from 'src/app/services/dining-session/dining-session-service';
import { MenuImageCarouselComponent } from './components/menu-image-carousel/menu-image-carousel.component';
import { QtyStepperComponent } from './components/qty-stepper/qty-stepper.component';

type MenuTab = ProductType;

interface TabDef {
  id: MenuTab;
  label: string;
}

const TABS: TabDef[] = [
  { id: 'dish', label: 'Platos' },
  { id: 'drink', label: 'Bebidas' },
  { id: 'dessert', label: 'Postres' },
];

@Component({
  selector: 'app-client-menu',
  templateUrl: './client-menu.page.html',
  styleUrls: ['./client-menu.page.scss'],
  standalone: true,
  imports: [
    CommonModule,
    IonContent,
    IonIcon,
    BrandBackHeaderComponent,
    MenuImageCarouselComponent,
    QtyStepperComponent,
  ],
})
export class ClientMenuPage implements ViewWillEnter {
  private productService = inject(ProductService);
  private orderService = inject(OrderService);
  private diningSessionService = inject(DiningSessionService);
  private auth = inject(SupaAuthService);
  private feedback = inject(UiFeedbackProcess);
  private router = inject(Router);

  protected readonly tabs = TABS;
  protected isLoading = signal(true);
  protected hasError = signal(false);
  protected products = signal<MenuProduct[]>([]);
  protected activeTab = signal<MenuTab>('dish');

  protected filteredProducts = computed(() =>
    this.products().filter(p => p.type === this.activeTab()),
  );

  protected countsByTab = computed(() => {
    const counts: Record<MenuTab, number> = { dish: 0, drink: 0, dessert: 0 };
    for (const p of this.products()) counts[p.type]++;
    return counts;
  });

  protected isCarouselOpen = signal(false);
  protected carouselProduct = signal<MenuProduct | null>(null);

  // Draft persistido en DB. Se hidrata en ionViewWillEnter junto al menú.
  protected draft = signal<Order | null>(null);

  // product_id que tiene un call al backend en vuelo. Drive del spinner inline en el stepper.
  protected updatingProductId = signal<number | null>(null);

  // qty por product_id derivada del draft.
  protected cartQtyByProduct = computed<Record<number, number>>(() => {
    const order = this.draft();
    if (!order) return {};
    const map: Record<number, number> = {};
    for (const item of order.items) map[item.product_id] = item.qty;
    return map;
  });

  protected cartItemCount = computed(() =>
    Object.values(this.cartQtyByProduct()).reduce((sum, qty) => sum + qty, 0),
  );

  protected cartTotal = computed(() => this.draft()?.total_amount ?? 0);

  private listRef = viewChild<ElementRef<HTMLDivElement>>('listEl');

  constructor() {
    addIcons({ bagHandleOutline, chevronForwardOutline, imageOutline, refreshOutline, restaurantOutline, timeOutline });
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
    if (cardH > 0) el.style.setProperty('--menu-card-h', `${cardH}px`);
  }

  async ionViewWillEnter() {
    await Promise.all([this.loadMenu(), this.loadDraft()]);
  }

  protected onSelectTab(tab: MenuTab): void {
    this.activeTab.set(tab);
  }

  protected async onRetry(): Promise<void> {
    await this.loadMenu();
  }

  protected onOpenCarousel(product: MenuProduct): void {
    if (product.imageUrls.length === 0) return;
    this.carouselProduct.set(product);
    this.isCarouselOpen.set(true);
  }

  protected onCloseCarousel(): void {
    this.isCarouselOpen.set(false);
    this.carouselProduct.set(null);
  }

  protected qtyOf(productId: number): number {
    return this.cartQtyByProduct()[productId] ?? 0;
  }

  protected async onAddProduct(productId: number): Promise<void> {
    if (this.updatingProductId() !== null) return;
    this.updatingProductId.set(productId);
    try {
      const order = await this.ensureDraft();
      if (!order) return;
      const result = await this.orderService.addItem(order.id, productId, 1);
      if (!result.success) {
        await this.feedback.notifyError('No pudimos agregar el producto. Probá de nuevo.');
        return;
      }
      await this.refreshDraft();
    } finally {
      this.updatingProductId.set(null);
    }
  }

  protected async onRemoveProduct(productId: number): Promise<void> {
    if (this.updatingProductId() !== null) return;
    const order = this.draft();
    if (!order) return;
    const item = order.items.find(i => i.product_id === productId);
    if (!item) return;
    this.updatingProductId.set(productId);
    try {
      const result = await this.orderService.updateItemQty(item.id, item.qty - 1);
      if (!result.success) {
        await this.feedback.notifyError('No pudimos actualizar el pedido. Probá de nuevo.');
        return;
      }
      await this.refreshDraft();
    } finally {
      this.updatingProductId.set(null);
    }
  }

  protected onViewOrder(): void {
    this.router.navigateByUrl('/cliente/pedido');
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

  private async loadMenu(): Promise<void> {
    this.isLoading.set(true);
    this.hasError.set(false);
    await this.feedback.openModal();

    try {
      const result = await this.productService.getMenuProducts();
      if (!result.success || !result.data) {
        this.hasError.set(true);
        this.products.set([]);
        await this.feedback.notifyError('No pudimos cargar el menú. Probá de nuevo.');
        return;
      }
      this.products.set(result.data);
    } finally {
      await this.feedback.closeModal();
      this.isLoading.set(false);
    }
  }

  /**
   * Trae (sin crear) el draft existente para rehidratar el cart al entrar.
   */
  private async loadDraft(): Promise<void> {
    const sessionId = await this.resolveSessionId();
    if (!sessionId) {
      this.draft.set(null);
      return;
    }
    const result = await this.orderService.getActiveDraft(sessionId);
    this.draft.set(result.success ? result.order : null);
  }

  private async refreshDraft(): Promise<void> {
    const order = this.draft();
    if (!order) {
      await this.loadDraft();
      return;
    }
    const result = await this.orderService.getActiveDraft(order.dining_session_id);
    this.draft.set(result.success ? result.order : null);
  }

  /**
   * Asegura un draft activo creando uno si hace falta. Devuelve null si no se pudo.
   */
  private async ensureDraft(): Promise<Order | null> {
    const existing = this.draft();
    if (existing) return existing;

    const sessionId = await this.resolveSessionId();
    if (!sessionId) {
      await this.feedback.notifyError('No encontramos tu sesión en la mesa.');
      return null;
    }

    const result = await this.orderService.getOrCreateDraft(sessionId);
    if (!result.success || !result.order) {
      await this.feedback.notifyError(result.error ?? 'No pudimos abrir el pedido. Probá de nuevo.');
      return null;
    }
    this.draft.set(result.order);
    return result.order;
  }

  private async resolveSessionId(): Promise<string | null> {
    const session = await this.auth.getSession();
    const userId = session?.user?.id;
    if (!userId) return null;
    const result = await this.diningSessionService.getActiveSessionForUser(userId);
    return result.success ? result.data?.id ?? null : null;
  }
}
