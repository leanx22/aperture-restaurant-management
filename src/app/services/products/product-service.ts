import { inject, Injectable } from '@angular/core';
import { ProductData } from 'src/app/products/new-product/productData';
import { SUPABASE_CLIENT } from 'src/app/tokens/supabase/supabase.token';
import { SupaStorageService } from '../supabase/storage/supa-storage-service';

@Injectable({
  providedIn: 'root',
})
export class ProductService {
  private supabase = inject(SUPABASE_CLIENT);
  private supaStorage = inject(SupaStorageService);
  
  private productImageBucketId = "product-images";
  private productsTableName = "products"

  /** Da de alta un nuevo producto en supabase
   *  
   * @param data Datos del nuevo producto
   * @returns Resultado de la operación
   */
  async uploadProduct(data: ProductData){
    const uploadedImagesPaths: string[] = [];
    const uploadedImagesUrls: string[] = [];

    try{
      //Subo las fotos
      for(let i=0; i<data.photos.length; i++){
        const result = await this.supaStorage.uploadImage(
          this.productImageBucketId,
          data.photos[i],
          `${data.name.toLowerCase().replace(/ /g, "_")}_${Date.now()}_${i}` //Nombre + fecha + indice
        )

        uploadedImagesPaths.push(result.path);
        uploadedImagesUrls.push(result.publicUrl);
      
      }
      
      //Insert a la DB
      const dbResponse = await this.supabase
        .from(this.productsTableName)
        .insert({
          name: data.name,
          description: data.description,
          elaboration_time: data.elaborationTime,
          price: data.price,
          type: data.type,
          photos: uploadedImagesUrls
        });

      if(dbResponse.error){
        throw dbResponse.error;
      }

      return {success: true};

    }catch(error){ //Si hay error, elimino las fotos subidas.
      console.error("Error al intentar crear el producto:", error);
      if(uploadedImagesPaths.length > 0){
        console.error("Eliminando las imagenes subidas...");
        await this.supaStorage.deleteImages(uploadedImagesPaths, this.productImageBucketId);
        console.warn("Las imagenes huerfanas fueron eliminadas");
      }
      return {success: false, error};
    }
  }
}
