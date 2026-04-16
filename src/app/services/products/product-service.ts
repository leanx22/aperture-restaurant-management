import { inject, Injectable } from '@angular/core';
import { ProductData } from 'src/app/products/new-product/productData';
import { SUPABASE_CLIENT } from 'src/app/tokens/supabase/supabase.token';
import { CameraService } from '../camera-utils/camera-service';

@Injectable({
  providedIn: 'root',
})
export class ProductService {
  private supabase = inject(SUPABASE_CLIENT);
  private cameraService = inject(CameraService);

  async uploadProduct(data: ProductData){
    try{
      const imageUrls = [];
      for(const [index, photobase64] of data.photos.entries()){
        const filename = `product_${Date.now()}_${index}.jpg`
        const blob = this.cameraService.base64ToBlob(photobase64);
        const {error:storageError} = await this.supabase.storage
          .from('product-images')
          .upload(filename, blob);
        if(storageError) throw storageError;
        const {data:urlData} = this.supabase.storage.from('product-images').getPublicUrl(filename);
        imageUrls.push(urlData.publicUrl);
      }

      const { error: dbError } = await this.supabase
        .from('products')
        .insert({
          name: data.name,
          description: data.description,
          price: data.price,
          elaboration_time: data.elaborationTime,
          type: data.type,
          photos: imageUrls
      });

      if(dbError) throw dbError;
      return {success:true};
    }catch(error){
      console.error("No se pudo subir el producto: ",error);
      return {success: false, error};
    }
  }
}
