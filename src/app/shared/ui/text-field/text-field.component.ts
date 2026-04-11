import { Component, EventEmitter, Input, Output } from '@angular/core';
import { IonInput, IonItem } from '@ionic/angular/standalone';

@Component({
  selector: 'app-text-field',
  templateUrl: './text-field.component.html',
  styleUrl: './text-field.component.scss',
  imports: [IonItem, IonInput]
})
export class TextFieldComponent {
  @Input() inputId = '';
  @Input() label = '';
  @Input() placeholder = '';
  @Input() type = 'text';
  @Input() value = '';
  @Input() hasTrailingSlot = false;
  @Output() valueChange = new EventEmitter<string>();

  onInput(event: CustomEvent<{ value?: string | null }>) {
    const nextValue = event.detail?.value;
    this.valueChange.emit(typeof nextValue === 'string' ? nextValue : '');
  }
}
