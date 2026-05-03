import { Component, Input } from '@angular/core';

@Component({
    selector: 'app-status-badge',
    templateUrl: './status-badge.component.html',
    standalone: true
})
export class StatusBadgeComponent {
    @Input() status: string = '';

    getStatusClass(status: string): string {
        switch (status) {
            case 'approved':
                return 'bg-emerald-100 border-emerald-700 text-emerald-800';
            case 'rejected':
                return 'bg-rose-100 border-rose-700 text-rose-800';
            case 'pending':
                return 'bg-amber-100 border-amber-700 text-amber-800';
            default:
                return '';
        }
    }

    getStatusText(status: string): string {
        switch (status) {
            case 'approved':
                return 'Aprobado';
            case 'rejected':
                return 'Rechazado';
            case 'pending':
                return 'Pendiente';
            default:
                return '';
        }
    }
}
