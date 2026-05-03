import { Component, inject } from '@angular/core';
import { FormGroup, FormControl, Validators, ReactiveFormsModule } from '@angular/forms';
import { Table, TableCreateRequest, TableService } from 'src/app/services/supabase/table-management/table-service';
import { CameraService } from 'src/app/services/camera-utils/camera-service';
import { UiFeedbackProcess } from 'src/app/services/ui-feedback-process/ui-feedback-process';
import { CommonModule } from '@angular/common';
import { IonicModule } from '@ionic/angular';
  import { QRCodeComponent } from "angularx-qrcode";

@Component({
  selector: 'app-table-management',
  templateUrl: './table-management.page.html',
  styleUrls: ['./table-management.page.scss'],
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    IonicModule,
    QRCodeComponent
]
})
export class TableManagementPage{

  private tableService = inject(TableService);
  private cameraService = inject(CameraService);
  private reportService = inject(UiFeedbackProcess);

  previewUrl: string | null = null; 
  generateQr = "";
  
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
  
  async takePicture() {
    const result = await this.cameraService.takePicture();
    if (result) {
      this.previewUrl = URL.createObjectURL(result.blob); 
      this.tableForm.patchValue({ photo: result.blob as any }); 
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
      const { data: existingTable } = await this.tableService.getTableInfoById(Number(tableId));

      if (existingTable) {
        this.reportService.notifyError('El número de mesa ya se encuentra registrado');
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
        this.reportService.notifySucess('Mesa registrada con éxito'); 
        this.tableForm.reset({ table_type: 'standard' });
        this.previewUrl = null;
        this.generateQr = result.data.toString();
      } else {
        this.reportService.notifyError(result.data as string);
      }

    } catch (error: any) {        
      this.reportService.notifyError(error.message || 'Error desconocido'); 
    } 
  }
}
