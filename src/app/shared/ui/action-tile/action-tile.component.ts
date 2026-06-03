import { Component, EventEmitter, Input, Output } from '@angular/core';
import { IonIcon } from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { cardOutline,
  cashOutline,
  gameControllerOutline, menuOutline, qrCodeOutline, receiptOutline,
  peopleOutline,
  gridOutline,
  personAddOutline,
  barChartOutline,
  pinOutline,
  beerOutline,
  pizzaOutline,
  restaurantOutline,
  wineOutline,
  clipboardOutline,
  readerOutline,
  pieChartOutline,
  trendingUpOutline,
  starOutline,
  checkmarkCircleOutline,
  chatbubbleEllipsesOutline} from 'ionicons/icons';

@Component({
  selector: 'app-action-tile',
  templateUrl: './action-tile.component.html',
  styleUrl: './action-tile.component.scss',
  imports: [IonIcon]
})
export class ActionTileComponent {
  @Input() title = '';
  @Input() icon = 'menu-outline';
  @Input() subtitle = '';
  @Input() subtitleIcon: string | null = null;
  @Input() disabled = false;
  @Output() pressed = new EventEmitter<void>();

  onPress(): void {
    if (this.disabled) return;
    this.pressed.emit();
  }

  constructor() {
    addIcons({ cardOutline,
      cashOutline,
      menuOutline, qrCodeOutline, gameControllerOutline, receiptOutline,
      peopleOutline,
      gridOutline,
      personAddOutline,
      barChartOutline,
      pinOutline,
      beerOutline,
      pizzaOutline,
      restaurantOutline,
      wineOutline,
      clipboardOutline,
      readerOutline,
      pieChartOutline,
      trendingUpOutline,
      starOutline,
      checkmarkCircleOutline,
      chatbubbleEllipsesOutline,
     });
  }
}
