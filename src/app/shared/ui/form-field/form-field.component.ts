import { Component, EventEmitter, Input, Output } from '@angular/core';
import { IonInput, IonItem } from '@ionic/angular/standalone';

@Component({
  selector: 'app-form-field',
  templateUrl: './form-field.component.html',
  styleUrl: './form-field.component.scss',
  imports: [IonItem, IonInput],
  standalone: true
})
export class FormFieldComponent {
  @Input() inputId = '';
  @Input() label = '';
  @Input() placeholder = '';
  @Input() type = 'text';
  @Input() value = '';
  @Input() hasTrailingSlot = false;
  @Input() inputmode: 'text' | 'decimal' | 'numeric' | 'email' | 'search' | 'tel' | 'url' | 'none' | undefined;
  @Input() min: number | null = null;
  @Input() max: number | null = null;
  @Input() step: number | string | null = null;
  @Input() disabled = false;
  @Input() compact = false;
  @Input() hasError = false;
  @Output() valueChange = new EventEmitter<string>();
  @Output() focused = new EventEmitter<void>();
  @Output() blurred = new EventEmitter<void>();

  onInput(event: CustomEvent<{ value?: string | null }>) {
    const nextValue = event.detail?.value;
    this.valueChange.emit(typeof nextValue === 'string' ? nextValue : '');
  }

  onFocus() {
    this.focused.emit();
  }

  onBlur() {
    this.blurred.emit();
  }
}
