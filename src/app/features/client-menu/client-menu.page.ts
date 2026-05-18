import { Component, computed, effect, ElementRef, inject, signal, viewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IonContent, IonIcon, ViewWillEnter } from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { addOutline, bagHandleOutline, chevronForwardOutline, imageOutline, refreshOutline, removeOutline, restaurantOutline, timeOutline } from 'ionicons/icons';

const CARDS_PER_VIEW = 3;
const CARD_GAP_PX = 12;

import { BrandBackHeaderComponent } from 'src/app/shared/ui/brand-back-header/brand-back-header.component';
import { MenuProduct, ProductService, ProductType } from 'src/app/services/products/product-service';
import { UiFeedbackProcess } from 'src/app/services/ui-feedback-process/ui-feedback-process';
import { MenuImageCarouselComponent } from './components/menu-image-carousel/menu-image-carousel.component';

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
  ],
})
export class ClientMenuPage implements ViewWillEnter {
  private productService = inject(ProductService);
  private feedback = inject(UiFeedbackProcess);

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

  // Carrito local (sin persistencia — solo para preview de UI; P12 completo va en proxima branch)
  protected cart = signal<Record<number, number>>({});

  protected cartItemCount = computed(() =>
    Object.values(this.cart()).reduce((sum, qty) => sum + qty, 0),
  );

  protected cartTotal = computed(() => {
    const cart = this.cart();
    const byId = new Map(this.products().map(p => [p.id, p]));
    let total = 0;
    for (const [idStr, qty] of Object.entries(cart)) {
      const product = byId.get(Number(idStr));
      if (product) total += product.price * qty;
    }
    return total;
  });

  private listRef = viewChild<ElementRef<HTMLDivElement>>('listEl');

  constructor() {
    addIcons({ addOutline, bagHandleOutline, chevronForwardOutline, imageOutline, refreshOutline, removeOutline, restaurantOutline, timeOutline });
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
    await this.loadMenu();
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
    return this.cart()[productId] ?? 0;
  }

  protected onAddProduct(productId: number): void {
    this.cart.update(c => ({ ...c, [productId]: (c[productId] ?? 0) + 1 }));
  }

  protected onRemoveProduct(productId: number): void {
    this.cart.update(c => {
      const next = { ...c };
      const cur = next[productId] ?? 0;
      if (cur <= 1) delete next[productId];
      else next[productId] = cur - 1;
      return next;
    });
  }

  protected async onViewOrder(): Promise<void> {
    await this.feedback.toastMessage('Pantalla del pedido — próximamente.', 'warning', 1800);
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
}
