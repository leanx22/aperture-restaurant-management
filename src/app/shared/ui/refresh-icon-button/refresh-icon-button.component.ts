import { Component, Input, Output, EventEmitter } from '@angular/core';
import { IonIcon } from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { refreshOutline } from 'ionicons/icons';

@Component({
    selector: 'app-refresh-icon-button',
    templateUrl: './refresh-icon-button.component.html',
    styleUrls: ['./refresh-icon-button.component.scss'],
    imports: [IonIcon],
    standalone: true
})
export class RefreshIconButtonComponent {
    @Input() disabled = false;
    @Output() refresh = new EventEmitter<void>();

    constructor() {
        addIcons({ refreshOutline });
    }
}
