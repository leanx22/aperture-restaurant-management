import { Component, EventEmitter, Input, Output } from '@angular/core';
import { IonItem, IonTextarea } from '@ionic/angular/standalone';

@Component({
  selector: 'app-textarea-field',
  templateUrl: './textarea-field.component.html',
  styleUrl: './textarea-field.component.scss',
  imports: [IonItem, IonTextarea],
  standalone: true
})
export class TextareaFieldComponent {
  @Input() inputId = '';
  @Input() label = '';
  @Input() placeholder = '';
  @Input() value = '';
  @Input() rows = 5;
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
