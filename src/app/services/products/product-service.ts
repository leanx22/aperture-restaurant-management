import { inject, Injectable } from '@angular/core';
import { ProductData } from 'src/app/mover/products/new-product/productData';
import { SUPABASE_CLIENT } from 'src/app/tokens/supabase/supabase.token';
import { SupaStorageService } from '../supabase/storage/supa-storage-service';

@Injectable({
  providedIn: 'root',
})
export class ProductService {
  private supabase = inject(SUPABASE_CLIENT);
  private supaStorage = inject(SupaStorageService);
  
  //Mandar e env o conf
  private productImageBucketId = "product-images";
  private productsTableName = "products"

  /** Da de alta un nuevo producto en supabase.
   *  Crea una nueva entreda en la tabla y sube las imágenes a SupaStorage.
   * En caso de error, las imágenes subidas serán eliminadas para evitar fugas de memoria en el storage.
   * @param data Datos del nuevo producto
   * @returns Resultado de la operación y mensaje de error si se da el caso.
   */
  async uploadProduct(data: ProductData):Promise<{success: boolean, error: string|undefined}>{
    const uploadPromises = data.photos.map((photo, index)=>{
      const filename = `${data.name.toLowerCase().replace(/ /g, "_")}_${Date.now()}_${index}`
      return this.supaStorage.uploadImage(this.productImageBucketId, photo, filename);
    });

    const uploadResults = await Promise.allSettled(uploadPromises);
    const successfullUploads = uploadResults.filter(res=>res.status === 'fulfilled')
    .map(res=>(res as PromiseFulfilledResult<any>).value);
    const failedUploads = uploadResults.filter(res => res.status === 'rejected');

    try{

      if(failedUploads.length > 0){
        console.error(failedUploads.length+" imagene[s] no pudieron subirse. Abortando");
        throw new Error("IMAGE_UPLOAD_ERROR");
      }

      const uploadedImagesUrls = successfullUploads.map(img => img.publicUrl);
      const insertResult = await this.supabase
      .from(this.productsTableName)
      .insert({
        name: data.name,
        description: data.description,
        elaboration_time: data.elaborationTime,
        price: data.price,
        type: data.type,
        photos: uploadedImagesUrls
      });

      if(insertResult.error) throw insertResult.error;
      
      return {success: true, error: undefined};
    }catch(error: any){
      const pathsToDelete = successfullUploads.map(img=>img.path);
      pathsToDelete.forEach((path)=>{
        console.log("Ruta a eliminar: "+path);
      });
      if(pathsToDelete.length > 0){
        const deleteResult = await this.supaStorage.deleteImages(pathsToDelete, this.productImageBucketId);
        if(deleteResult.error){
          console.warn("No se pudo eliminar las imagenes huerfanas: "+deleteResult.error.message+"\n La app puede seguir funcionando.");
        }else{
          console.info("Se eliminaron las imágenes huerfanas.");
        }
      }

      if(error && error.message ==="IMAGE_UPLOAD_ERROR"){
        return {success:false, error:"Ocurrió un error al subir las fotos."};
      }

      if(error && error.code === '23505'){
        return {success:false, error:"El producto ya existe."};
      }

      return{success: false, error:"No se pudo guardar el producto en la base de datos."}
    }
  }
}
