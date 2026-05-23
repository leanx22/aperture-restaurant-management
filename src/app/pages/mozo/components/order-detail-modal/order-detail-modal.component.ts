import { Component, computed, input, output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IonContent, IonIcon } from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { closeOutline, restaurantOutline, timeOutline, wineOutline } from 'ionicons/icons';

import { Order } from 'src/app/services/order/order-service';
import { PrimaryButtonComponent } from 'src/app/shared/ui/primary-button/primary-button.component';
import { SecondaryButtonComponent } from 'src/app/shared/ui/secondary-button/secondary-button.component';

@Component({
  selector: 'app-order-detail-modal',
  templateUrl: './order-detail-modal.component.html',
  styleUrl: './order-detail-modal.component.scss',
  standalone: true,
  imports: [
    CommonModule,
    IonContent,
    IonIcon,
    PrimaryButtonComponent,
    SecondaryButtonComponent,
  ],
})
export class OrderDetailModalComponent {
  readonly tableLabel = input('');
  readonly order = input<Order | null>(null);
  readonly isLoading = input(false);
  readonly isActing = input(false);

  readonly close = output<void>();
  readonly accept = output<void>();
  readonly reject = output<void>();

  protected readonly items = computed(() => this.order()?.items ?? []);
  protected readonly kitchenItems = computed(() =>
    this.items().filter((i) => i.product?.type === 'dish' || i.product?.type === 'dessert'),
  );
  protected readonly barItems = computed(() =>
    this.items().filter((i) => i.product?.type === 'drink'),
  );

  private readonly priceFmt = new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency: 'ARS',
    maximumFractionDigits: 0,
  });

  constructor() {
    addIcons({ closeOutline, restaurantOutline, timeOutline, wineOutline });
  }

  formatPrice(value: number): string {
    return this.priceFmt.format(value);
  }

  formatTime(minutes: number): string {
    if (!minutes || minutes <= 0) return 'A la vista';
    if (minutes < 60) return `${minutes} min`;
    const hours = Math.floor(minutes / 60);
    const rest = minutes % 60;
    return rest === 0 ? `${hours} h` : `${hours} h ${rest} min`;
  }

  subtotal(qty: number, unit: number): number {
    return qty * unit;
  }
}
