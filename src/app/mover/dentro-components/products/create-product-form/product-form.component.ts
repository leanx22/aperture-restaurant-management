import { Component, inject} from '@angular/core';
import { ReactiveFormsModule, NonNullableFormBuilder, Validators } from '@angular/forms';
import { ProductData } from 'src/app/mover/products/new-product/productData';
import { CameraService } from 'src/app/services/camera-utils/camera-service';
import { ProductService } from 'src/app/services/products/product-service';
import { SupaStorageService } from 'src/app/services/supabase/storage/supa-storage-service';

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

  isUploading: boolean = false;
  photos: Blob[] = [];
  photosPreviews: string[] = [];

  productForm = this.fb.group({
    name: ['', [Validators.required, Validators.minLength(3)]],
    price: [0, [Validators.required, Validators.min(1)]],
    description: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(250)]],
    prepTime: [0, [Validators.required, Validators.min(1)]], //EN MINUTOS
    productType: ['dish', [Validators.required]] // Esto tenemos que cambiarlo dependiendo del rol del usuario!
    //Si es cocinero puede elegir PLATO y POSTRE. Si es cantinero sólo puede seleccionar BEBIDA.
  });

  async takePhoto(){
    if(this.photos.length >= 3){
      console.warn("Maximo de 3 fotos.");
      return;
    }
    const photo = await this.cameraService.takePicture();
    if(photo == null) return;
    this.photosPreviews.push(URL.createObjectURL(photo.blob));
    this.photos.push(photo.blob);
  }

  async selectPhotoFromGallery(){
    if(this.photos.length >= 3){
      console.warn("Maximo de 3 fotos.");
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
  }

  removePhoto(index: number): void{
    URL.revokeObjectURL(this.photosPreviews[index]);
    this.photosPreviews.splice(index,1);
    this.photos.splice(index, 1);
  }

  private clearPhotosMemory(): void {
    this.photosPreviews.forEach(url => URL.revokeObjectURL(url));
    this.photosPreviews = [];
    this.photos = [];
  }

  async onSubmit(): Promise<void>{
    if(!this.productForm.valid){
      this.productForm.markAllAsTouched();
      return;
    }
    if(this.photos.length < 3){
      console.warn("Minimo 3 fotos!");
      return;
    }
    if(this.isUploading) return;

    this.isUploading = true;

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
      console.log("Se dió de alta el nuevo producto: ", newProduct.name);
      this.productForm.reset();
      this.clearPhotosMemory();
    }else{
      console.error("No se pudo dar de alta el nuevo producto: "+result.error);
    }
    this.isUploading = false;
  }
}