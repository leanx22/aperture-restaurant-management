import { CommonModule } from '@angular/common';
import { Component, Input, OnChanges, OnDestroy, SimpleChanges, inject } from '@angular/core';
import { ReactiveFormsModule, NonNullableFormBuilder, Validators } from '@angular/forms';
import { ProductData } from 'src/app/mover/products/new-product/productData';
import { CameraService } from 'src/app/services/camera-utils/camera-service';
import { ProductService } from 'src/app/services/products/product-service';
import { UiFeedbackProcess } from 'src/app/services/ui-feedback-process/ui-feedback-process';
import { PhotoUploadPanelComponent } from 'src/app/shared/ui/photo-upload-panel/photo-upload-panel.component';
import { PrimaryButtonComponent } from 'src/app/shared/ui/primary-button/primary-button.component';
import { SecondaryButtonComponent } from 'src/app/shared/ui/secondary-button/secondary-button.component';
import { FormFieldComponent } from 'src/app/shared/ui/form-field/form-field.component';
import { TextareaFieldComponent } from 'src/app/shared/ui/textarea-field/textarea-field.component';

@Component({
  selector: 'app-product-form',
  templateUrl: './product-form.component.html',
  styleUrls: ['./product-form.component.scss'],
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    PhotoUploadPanelComponent,
    FormFieldComponent,
    TextareaFieldComponent,
    PrimaryButtonComponent,
    SecondaryButtonComponent,
  ]
})
export class ProductFormComponent implements OnDestroy, OnChanges {
  private fb = inject(NonNullableFormBuilder);
  private cameraService = inject(CameraService);
  private productService = inject(ProductService);
  private reportService = inject(UiFeedbackProcess);

  @Input() entityLabel = 'producto';
  @Input() typeSelectorLabel = 'Tipo de producto';
  @Input() typeOptions: Array<{ value: 'dish' | 'drink' | 'dessert'; label: string }> = [
    { value: 'dish', label: 'Plato' },
    { value: 'drink', label: 'Bebida' },
    { value: 'dessert', label: 'Postre' }
  ];
  @Input() fixedType: 'dish' | 'drink' | 'dessert' | null = null;

  isUploading: boolean = false;
  submitAttempted = false;
  currentStep: 1 | 2 = 1;
  photos: Blob[] = [];
  photosPreviews: string[] = [];
  activePhotoIndex = 0;
  formMessage = '';
  formMessageType: 'error' | 'success' | '' = '';

  productForm = this.fb.group({
    name: ['', [Validators.required, Validators.minLength(3)]],
    price: [0, [Validators.required, Validators.min(1)]],
    description: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(250)]],
    prepTime: [0, [Validators.required, Validators.min(1)]], //EN MINUTOS
    productType: ['dish' as 'dish' | 'drink' | 'dessert', [Validators.required]]
  });

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['fixedType'] || changes['typeOptions']) {
      this.applyTypeContext();
    }
  }

  ngOnDestroy(): void {
    this.clearPhotosMemory();
  }

  get shouldShowTypeSelector(): boolean {
    return !this.fixedType && this.typeOptions.length > 1;
  }

  get currentEntityLabelCapitalized(): string {
    return this.currentEntityLabel.charAt(0).toUpperCase() + this.currentEntityLabel.slice(1);
  }

  get entityWithArticle(): string {
    return this.getEntityWithArticle(this.currentEntityLabel);
  }

  get entityNameLabel(): string {
    return this.currentEntityLabel === 'bebida'
      ? 'Nombre de la bebida'
      : `Nombre del ${this.currentEntityLabel}`;
  }

  get currentEntityLabel(): string {
    const selectedType = this.productForm.controls.productType.value;

    if (selectedType === 'drink') {
      return 'bebida';
    }

    if (selectedType === 'dessert') {
      return 'postre';
    }

    if (selectedType === 'dish') {
      return 'plato';
    }

    return this.entityLabel;
  }

  get namePlaceholder(): string {
    if (this.currentEntityLabel === 'bebida') {
      return 'Ej. Limonada con menta';
    }

    if (this.currentEntityLabel === 'postre') {
      return 'Ej. Flan casero';
    }

    return 'Ej. Lomo al plato';
  }

  get descriptionPlaceholder(): string {
    if (this.currentEntityLabel === 'bebida') {
      return 'Contá qué incluye o cómo se sirve';
    }

    if (this.currentEntityLabel === 'postre') {
      return 'Contá brevemente los ingredientes principales o la presentación';
    }

    return 'Contá brevemente qué incluye o cómo se presenta';
  }

  get canSubmit(): boolean {
    if (this.isUploading) return false;
    return this.currentStep === 1 ? this.productForm.valid : this.productForm.valid && this.photos.length === 3;
  }

  get canProceedStep(): boolean {
    return this.productForm.valid && !this.isUploading;
  }

  get canGoBackStep(): boolean {
    return this.currentStep === 2 && !this.isUploading;
  }

  get remainingPhotosCount(): number {
    return Math.max(0, 3 - this.photos.length);
  }

  get shouldShowPhotoError(): boolean {
    return this.currentStep === 2 && this.submitAttempted && this.photos.length < 3;
  }

  get hasPhotoPreview(): boolean {
    return this.photosPreviews.length > 0;
  }

  get activePhotoPreview(): string {
    return this.photosPreviews[this.activePhotoIndex] ?? '';
  }

  private getEntityWithArticle(entityLabel: string): string {
    return entityLabel === 'bebida' ? `la ${entityLabel}` : `el ${entityLabel}`;
  }

  private applyTypeContext(): void {
    const fallbackType = this.typeOptions[0]?.value ?? 'dish';
    const nextType = this.fixedType ?? fallbackType;
    this.productForm.controls.productType.setValue(nextType);
  }

  updateField(fieldName: 'name' | 'description' | 'price' | 'prepTime', value: string): void {
    const normalizedValue = fieldName === 'price' || fieldName === 'prepTime' ? Number(value) || 0 : value;
    this.productForm.controls[fieldName].setValue(normalizedValue as never);
    this.productForm.controls[fieldName].markAsTouched();
    this.clearFormMessage();
  }

  selectProductType(type: 'dish' | 'drink' | 'dessert'): void {
    if (this.fixedType) {
      return;
    }

    this.productForm.controls.productType.setValue(type);
    this.productForm.controls.productType.markAsTouched();
    this.clearFormMessage();
  }

  getControlError(fieldName: 'name' | 'description' | 'price' | 'prepTime'): string {
    const control = this.productForm.controls[fieldName];

    if (!control.touched || !control.errors) {
      return '';
    }

    if (control.errors['required']) {
      switch (fieldName) {
        case 'name':
          return `Ingresá el nombre del ${this.currentEntityLabel}.`;
        case 'description':
          return 'Ingresá una descripción.';
        case 'price':
          return 'Ingresá un precio válido.';
        case 'prepTime':
          return 'Ingresá el tiempo de preparación.';
      }
    }

    if (control.errors['minlength']) {
      if (fieldName === 'name') {
        return `El nombre del ${this.currentEntityLabel} debe tener al menos 3 caracteres.`;
      }

      return 'La descripción debe tener al menos 3 caracteres.';
    }

    if (control.errors['maxlength']) {
      return 'La descripción no puede superar los 250 caracteres.';
    }

    if (control.errors['min']) {
      return fieldName === 'price' ? 'El precio debe ser mayor a 0.' : 'El tiempo debe ser mayor a 0 minutos.';
    }

    return '';
  }

  private showFormMessage(type: 'error' | 'success', message: string): void {
    this.formMessageType = type;
    this.formMessage = message;
  }

  private clearFormMessage(): void {
    this.formMessageType = '';
    this.formMessage = '';
  }

  goToPreviousStep(): void {
    if (!this.canGoBackStep) return;
    this.currentStep = 1;
    this.clearFormMessage();
  }

  continueToPhotosStep(): void {
    if (this.productForm.valid) {
      this.currentStep = 2;
      this.clearFormMessage();
      return;
    }

    this.productForm.markAllAsTouched();
    this.showFormMessage('error', 'Revisá los campos marcados antes de continuar.');
    this.reportService.triggerErrorHaptic('medium');
  }

  selectPhotoByIndex(index: number): void {
    if (index < 0 || index >= this.photosPreviews.length) return;
    this.activePhotoIndex = index;
  }

  private resetForm(): void {
    const defaultType = this.fixedType ?? this.typeOptions[0]?.value ?? 'dish';

    this.productForm.reset({
      name: '',
      price: 0,
      description: '',
      prepTime: 0,
      productType: defaultType
    });

    this.productForm.markAsPristine();
    this.productForm.markAsUntouched();
    this.submitAttempted = false;
    this.activePhotoIndex = 0;
    this.currentStep = 1;
  }

  async takePhoto(){
    if(this.photos.length >= 3){
      this.showFormMessage('error', `Podés cargar hasta 3 fotos por ${this.currentEntityLabel}.`);
      return;
    }

    const photo = await this.cameraService.takePicture();
    if(photo == null) return;

    this.photosPreviews.push(URL.createObjectURL(photo.blob));
    this.photos.push(photo.blob);
    this.activePhotoIndex = this.photosPreviews.length - 1;
    this.clearFormMessage();
  }

  async selectPhotoFromGallery(){
    if(this.photos.length >= 3){
      this.showFormMessage('error', `Podés cargar hasta 3 fotos por ${this.currentEntityLabel}.`);
      return;
    }

    const photos = await this.cameraService.pickImagesFromGallery();
    if(photos.length == 0) return;
    
    const availableSlots = 3 - this.photos.length;
    const allowedPhotos = photos.slice(0, availableSlots);
    
    allowedPhotos.forEach((p)=>{
      this.photosPreviews.push(URL.createObjectURL(p.blob));
      this.photos.push(p.blob);
    });

    if (allowedPhotos.length > 0) {
      this.activePhotoIndex = this.photosPreviews.length - 1;
    }

    this.clearFormMessage();
  }

  removePhoto(index: number): void{
    URL.revokeObjectURL(this.photosPreviews[index]);
    this.photosPreviews.splice(index,1);
    this.photos.splice(index, 1);
    if (this.activePhotoIndex >= this.photosPreviews.length) {
      this.activePhotoIndex = Math.max(0, this.photosPreviews.length - 1);
    }
    this.clearFormMessage();
  }

  showPreviousPhoto(): void {
    if (this.activePhotoIndex <= 0) {
      return;
    }

    this.activePhotoIndex -= 1;
  }

  showNextPhoto(): void {
    if (this.activePhotoIndex >= this.photosPreviews.length - 1) {
      return;
    }

    this.activePhotoIndex += 1;
  }

  private clearPhotosMemory(): void {
    this.photosPreviews.forEach(url => URL.revokeObjectURL(url));
    this.photosPreviews = [];
    this.photos = [];
  }

  async onSubmit(): Promise<void>{
    if (this.currentStep === 1) {
      this.continueToPhotosStep();
      return;
    }

    this.submitAttempted = true;
    this.clearFormMessage();

    if(!this.productForm.valid){
      this.productForm.markAllAsTouched();
      this.showFormMessage('error', 'Revisá los campos marcados antes de guardar.');
      this.reportService.triggerErrorHaptic('medium');
      return;
    }

    if(this.photos.length < 3){
      this.showFormMessage('error', `Necesitás cargar exactamente 3 fotos para dar de alta ${this.entityWithArticle}.`);
      this.reportService.triggerErrorHaptic('medium');
      return;
    }

    if(this.isUploading) return;

    this.isUploading = true;
    await this.reportService.openModal();

    const rawData = this.productForm.getRawValue();
    const newProduct:ProductData = {
      name: rawData.name,
      description: rawData.description,
      price: rawData.price,
      elaborationTime: rawData.prepTime,
      type: rawData.productType,
      photos: this.photos
    }

    const result = await this.productService.createProduct(newProduct);
    if(result.success){
      this.reportService.notifySucess(`Se dio de alta ${this.entityWithArticle} ${newProduct.name}.`);
      this.resetForm();
      this.clearPhotosMemory();
    }else{
      this.reportService.notifyError(`No se pudo dar de alta ${this.entityWithArticle}: ${result.error}`);
    }

    this.isUploading = false;
  }
}
