import { Component, Input } from '@angular/core';

@Component({
  selector: 'app-auth-shell',
  templateUrl: './auth-shell.component.html',
  styleUrl: './auth-shell.component.scss',
  standalone: true
})
export class AuthShellComponent {
  @Input() brandName = 'Aperture';
  @Input() brandLogoSrc = 'assets/brand/logo-mark.png';
  @Input() brandLogoAlt = 'Aperture';
  @Input() title = '';
  @Input() subtitle = '';
  @Input() heroLogoSrc = '';
  @Input() heroLogoAlt = '';
  @Input() useCustomHeader = false;
}
