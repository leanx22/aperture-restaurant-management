import { Component, inject} from '@angular/core';
import { ReactiveFormsModule, NonNullableFormBuilder, Validators } from '@angular/forms';
import { CameraSource } from '@capacitor/camera';
import { ProductData } from 'src/app/products/new-product/productData';
import { CameraService } from 'src/app/services/camera-utils/camera-service';
import { ProductService } from 'src/app/services/products/product-service';

@Component({
  selector: 'app-product-form',
  templateUrl: './product-form.component.html',
  styleUrls: ['./product-form.component.scss'],
  imports: [
    ReactiveFormsModule
]
})
export class ProductFormComponent {
  private fb = inject(NonNullableFormBuilder);
  private cameraService = inject(CameraService);
  private productService = inject(ProductService);
  photos: string[] = [];

  productForm = this.fb.group({
    name: ['', [Validators.required, Validators.minLength(3)]],
    price: [0, [Validators.required, Validators.min(1)]],
    description: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(250)]],
    prepTime: [0, [Validators.required, Validators.min(1)]], //EN MINUTOS
    productType: ['dish', [Validators.required]] //Cambiar valor por defecto dependiendo del rol del usuario! / Podría ser un tipo.
  });

  async takePhoto(): Promise<void> {
    if(this.photos.length >= 3){
      console.warn("Maximo de 3 fotos.");
      return;
    }
    const photoDataUrl = await this.cameraService.takePicture(CameraSource.Camera);
    if(photoDataUrl!=null){
      this.photos.push(photoDataUrl);
    }else{
      console.warn("La cámara fue cerrada sin sacar ninguna foto");
    }
  }

  async selectPhotoFromGallery(): Promise<void> {
    if(this.photos.length >= 3){
      console.warn("Maximo de 3 fotos.");
      return;
    }
    const photoDataUrl = await this.cameraService.takePicture(CameraSource.Photos);
    if(photoDataUrl!=null){
      this.photos.push(photoDataUrl);
    }else{
      console.warn("La galería fue cerrada sin sacar ninguna foto");
    }
  }

  removePhoto(index: number): void{
    this.photos.splice(index, 1);
  }

  async onSubmit(): Promise<void>{
    if(!this.productForm.valid){
      this.productForm.markAllAsTouched();
      return;
    }
    
    const rawData = this.productForm.getRawValue();
    const newProduct:ProductData = {
      name: rawData.name,
      description: rawData.description,
      price: rawData.price,
      elaborationTime: rawData.prepTime,
      type: rawData.productType,
      photos: this.photos
    }

    const result = await this.productService.uploadProduct(newProduct);
    if(result.success){
      console.log("Nuevo producto: ",newProduct);
    }else{
      console.warn("Algo pasó");
    
    }
    
    this.productForm.reset();
    this.photos = [];
  }

}