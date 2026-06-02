import { Component, OnInit, output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { IonicModule } from '@ionic/angular';

@Component({
  selector: 'app-consultas',
  standalone: true,
  imports: [CommonModule, IonicModule, ReactiveFormsModule],
  templateUrl: './consultas.component.html',
  styleUrls: ['./consultas.component.scss'],
})
export class ConsultasComponent implements OnInit {

  form!: FormGroup;
  isSending = false;

  onSend = output<string>();

  constructor(private fb: FormBuilder) {}

  ngOnInit(): void {
    this.buildForm();
  }

  private buildForm(): void {
    this.form = this.fb.group({
      consulta: ['', [Validators.required, Validators.minLength(5)]],
    });
  }

  get consultaControl() {
    return this.form.get('consulta');
  }

  get isInvalid(): boolean {
    const ctrl = this.consultaControl;
    return !!(ctrl?.invalid && ctrl?.touched);
  }

  onSubmit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    // TODO: implement send logic
    const raws = this.form.getRawValue();
    this.onSend.emit(raws.consulta);
    this.form.reset();
    this.isSending = true;
  }

  onInputChange(): void {
    // TODO: implement on-change side effects if needed
  }

  onReset(): void {
    // TODO: implement reset logic if needed
    this.form.reset();
  }
}