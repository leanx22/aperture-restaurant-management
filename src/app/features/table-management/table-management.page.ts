import { Component, inject } from '@angular/core';
import { FormGroup, FormControl, Validators, ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Table, TableCreateRequest, TableService, TableType } from 'src/app/services/supabase/table-management/table-service';
import { CameraService } from 'src/app/services/camera-utils/camera-service';
import { UiFeedbackProcess } from 'src/app/services/ui-feedback-process/ui-feedback-process';
import { CommonModule } from '@angular/common';
import { IonicModule } from '@ionic/angular';
import { QRCodeComponent } from 'angularx-qrcode';
import { addIcons } from 'ionicons';
import { cameraOutline, qrCodeOutline } from 'ionicons/icons';
import { AuthShellComponent } from 'src/app/shared/ui/auth-shell/auth-shell.component';
import { BrandBackHeaderComponent } from 'src/app/shared/ui/brand-back-header/brand-back-header.component';
import { FormFieldComponent } from 'src/app/shared/ui/form-field/form-field.component';
import { PrimaryButtonComponent } from 'src/app/shared/ui/primary-button/primary-button.component';
import { SecondaryButtonComponent } from 'src/app/shared/ui/secondary-button/secondary-button.component';

type TableFormControlName = 'id' | 'capacity';

interface TableTypeOption {
  value: TableType;
  label: string;
}

interface CreatedTableSummary {
  id: string;
  capacity: string;
  typeLabel: string;
}

@Component({
  selector: 'app-table-management',
  templateUrl: './table-management.page.html',
  styleUrls: ['./table-management.page.scss'],
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    IonicModule,
    QRCodeComponent,
    AuthShellComponent,
    BrandBackHeaderComponent,
    FormFieldComponent,
    PrimaryButtonComponent,
    SecondaryButtonComponent,
    RouterLink
  ]
})
export class TableManagementPage {

  private tableService = inject(TableService);
  private cameraService = inject(CameraService);
  private reportService = inject(UiFeedbackProcess);

  previewUrl: string | null = null;
  generateQr = "";
  createdTableSummary: CreatedTableSummary | null = null;

  readonly tableTypeOptions: TableTypeOption[] = [
    { value: 'standard', label: 'Estándar' },
    { value: 'vip', label: 'VIP' },
    { value: 'low_movility', label: 'Movilidad reducida' },
  ];

  constructor() {
    addIcons({ cameraOutline, qrCodeOutline });
  }

  tableForm = new FormGroup({
    id: new FormControl('', [
      Validators.required,
      Validators.pattern('^[0-9]+$')
    ]),
    capacity: new FormControl('', [
      Validators.required,
      Validators.pattern('^[0-9]+$'),
      Validators.min(1),
      Validators.max(20)
    ]),
    table_type: new FormControl('standard', [Validators.required]),
    photo: new FormControl<Blob | null>(null, [Validators.required])
  });



  getFieldError(fieldName: string): string {
    const field = this.tableForm.get(fieldName);
    if (!field?.touched || !field.errors) return '';

    if (field.hasError('required')) return 'Este campo es obligatorio';
    if (field.hasError('pattern')) return 'Debe ser un número válido';
    if (field.hasError('min')) return 'Mínimo 1 comensal';
    if (field.hasError('max')) return 'Máximo 20 comensales';
    return '';
  }

  updateField(fieldName: TableFormControlName, value: string) {
    const control = this.tableForm.controls[fieldName];
    control.setValue(value);
    control.markAsTouched();
  }

  selectTableType(type: TableType) {
    this.tableForm.controls.table_type.setValue(type);
    this.tableForm.controls.table_type.markAsTouched();
  }

  getTableTypeLabel(type: string): string {
    return this.tableTypeOptions.find(option => option.value === type)?.label ?? 'Estándar';
  }

  async takePicture() {
    const result = await this.cameraService.takePicture();
    if (result) {
      if (this.previewUrl) {
        URL.revokeObjectURL(this.previewUrl);
      }
      this.previewUrl = URL.createObjectURL(result.blob);
      this.tableForm.patchValue({ photo: result.blob as any });
      this.tableForm.controls.photo.markAsTouched();
    }
  }

  async onSubmit() {
    if (this.tableForm.invalid) {
      this.tableForm.markAllAsTouched();
      this.reportService.triggerErrorHaptic('medium');
      return;
    }

    // Solución al error de tipos: Aseguramos string con ??????????????? '' 
    const raw = this.tableForm.getRawValue();
    const tableId = raw.id ?? '';
    const tableCapacity = raw.capacity ?? '';
    const tableType = raw.table_type ?? 'standard';

    try {
      await this.reportService.openModal();

      // 1. Verificamos existencia antes de crear
      const { success: tableLookupSuccess, data: existingTable } = await this.tableService.getTableInfoById(Number(tableId));

      if (!tableLookupSuccess) {
        await this.reportService.notifyError('No pudimos validar el número de mesa');
        return;
      }

      if (existingTable) {
        await this.reportService.notifyError('El número de mesa ya se encuentra registrado');
        return;
      }

      // 2. Mapeo al modelo Table
      const newTable: TableCreateRequest = {
        id: Number(tableId),
        capacity: Number(tableCapacity),
        table_type: tableType as any,
        table_state_type: 'available',
        photo: raw.photo as Blob
      };

      const idToString = newTable.id.toString()

      // 3. Ejecución del servicio
      const result = await this.tableService.createNewTable(newTable, "tables-images", idToString);

      if (result.success) {
        const createdTable = result.data as Table;
        this.createdTableSummary = {
          id: createdTable.id.toString(),
          capacity: createdTable.capacity.toString(),
          typeLabel: this.getTableTypeLabel(tableType),
        };
        await this.reportService.notifySucess('Mesa registrada con éxito');
        this.tableForm.reset({ table_type: 'standard' });
        this.previewUrl = null;
        this.generateQr = JSON.stringify({ type: 'table', tableId: createdTable.id });
        console.log('QR generado para mesa:', this.generateQr);
      } else {
        await this.reportService.notifyError(result.data as string);
      }

    } catch (error: any) {
      await this.reportService.notifyError(error.message || 'Error desconocido');
    }
  }

  registerAnotherTable() {
    this.resetState();
  }

  ionViewWillLeave() {
    this.resetState();
  }

  private resetState() {
    this.generateQr = '';
    this.createdTableSummary = null;
    this.tableForm.reset({ table_type: 'standard' });
    if (this.previewUrl) {
      URL.revokeObjectURL(this.previewUrl);
      this.previewUrl = null;
    }
  }
}
