import { inject, Injectable } from '@angular/core';
import { ProductData } from 'src/app/mover/products/new-product/productData';
import { SUPABASE_CLIENT } from 'src/app/tokens/supabase/supabase.token';
import { SupaStorageService } from '../supabase/storage/supa-storage-service';

export type ProductType = 'dish' | 'drink' | 'dessert';

export interface MenuProduct {
  id: number;
  name: string;
  description: string;
  price: number;
  elaborationTime: number;
  type: ProductType;
  imageUrls: string[];
}

@Injectable({
  providedIn: 'root',
})
export class ProductService {
  private supabase = inject(SUPABASE_CLIENT);
  private supaStorage = inject(SupaStorageService);
  
  //Mandar e env o conf
  private productImageBucketId = "product-images";
  private productsTableName = "products"
  private productsImagesTableName = "product_images";

  /** Da de alta un nuevo producto en supabase.
   * Crea una nueva entrada en la tabla y sube las imágenes a SupaStorage.
   * En caso de error, las imágenes subidas serán eliminadas para evitar fugas de memoria en el storage.
   * @param data Datos del nuevo producto
   * @returns Resultado de la operación y mensaje de error si se da el caso.
   */
  async createProduct(data: ProductData):Promise<{success: boolean, error: string|undefined}>{
    let imagesUploadResults: Awaited<ReturnType<typeof this.uploadProductImages>> | undefined;
    let newProductId: number | undefined;
    try{      
      imagesUploadResults = await this.uploadProductImages(data.photos);
      if(imagesUploadResults.failedUploads.length > 0) throw new Error('IMAGE_UPLOAD_ERROR');

      const productInsertResult = await this.insertProduct(data);
      if(productInsertResult.error) throw productInsertResult.error;
      newProductId = productInsertResult.data.id as number;
      
      const imagesInsertResult = await this.insertImagesPath(newProductId,imagesUploadResults.successfulUploads);
      if(imagesInsertResult.error) throw new Error('RELATION_INSERT_FAILED');

      return {success: true, error: undefined};
    }catch(error: any){
      
      if(imagesUploadResults && imagesUploadResults.successfulUploads.length > 0){
        const imagesToDelete = imagesUploadResults!.successfulUploads.map((img):string=>img.path);
        const deleteResult = await this.supaStorage.deleteImages(imagesToDelete, this.productImageBucketId);
        if(deleteResult.error) console.warn("No se pudo ejecutar la limpieza de imágenes: "+deleteResult.error.message);
        else console.log("Se ejecutó la limpieza de imágenes.");
      }

      if(error.message ==="IMAGE_UPLOAD_ERROR"){
        return {success:false, error:"Error en la subida de imágenes."};
      }

      //Perdón por el desorden de IFs
      if(error.message === 'RELATION_INSERT_FAILED'){
        let deleteResult;
        if(newProductId){
          deleteResult = await this.deleteProduct(newProductId);
          if(!deleteResult)return {success:false, error:"Falló el INSERT en la tabla de relación PRODUCTO - IMAGEN. No se pudo eliminar el producto!"};
        }
        return {success:false, error:"Falló el INSERT en la tabla de relación PRODUCTO - IMAGEN."};
      }      

      if(error && error.code === '23505'){
        return {success:false, error:"UNIQUE-CONSTRAINT. El producto probablemente esté duplicado."};
      }

      return{success: false, error:"No se pudo guardar el producto en la base de datos."}
    }
  }

  /**
   * Obtiene todos los productos con sus imágenes en URLs públicas, listos para mostrar en el menú del cliente.
   * Usa un solo round-trip con join a product_images.
   */
  async getMenuProducts(): Promise<{success: boolean, data: MenuProduct[] | null}>{
    const result = await this.supabase
      .from(this.productsTableName)
      .select(`id, name, description, price, elaboration_time, type, ${this.productsImagesTableName}(image_path)`)
      .order('type', { ascending: true })
      .order('name', { ascending: true });

    if(result.error || !result.data){
      return { success: false, data: null };
    }

    const menuProducts: MenuProduct[] = result.data.map((row: any) => {
      const paths: string[] = (row[this.productsImagesTableName] ?? []).map((img: any) => img.image_path);
      const imageUrls = paths.map(path =>
        this.supabase.storage.from(this.productImageBucketId).getPublicUrl(path).data.publicUrl
      );
      return {
        id: row.id,
        name: row.name,
        description: row.description,
        price: row.price,
        elaborationTime: row.elaboration_time,
        type: row.type,
        imageUrls
      };
    });

    return { success: true, data: menuProducts };
  }

  /**
   * Obtiene la información de un producto.
   * @param id Id del producto.
   * @returns Objeto con el resultado de la operación.
   */
  async getProductById(id: number){
    const result = await this.supabase
    .from(this.productsTableName)
    .select('*')
    .eq('id', id)
    .single();

    if(result.error) return {success: false, data:null}
    else return {success: true, data: result.data}
  }

  /**
   * Obtiene todos los PATHS (no urls) de imágenes que le correspondan a un producto.
   * @param id Identificador del producto el cual quiere obtenerse el paths de sus imágenes.
   * @returns Objeto con el resultado. Success TRUE | FALSE y data con PATHS | NULL
   */
  async getProductImagePaths(id: number): Promise<{success: boolean, data:string[]|null}>{
    const result = await this.supabase
    .from(this.productsImagesTableName)
    .select('image_path')
    .eq('product_id', id);

    if(result.error) return{
      success:false,
      data:null
    };

    const paths = result.data.map(img => img.image_path);
    return {
      success: true,
      data: paths
    }
  }

  /**
   * Elimina un producto y sus respectivas imágenes mediante su ID.
   * @param id identificador único del producto.
   * @returns Objeto con resultado de la operación.
   */
  async deleteProduct(id: number){
    const imagePaths = await this.getProductImagePaths(id);
    if(!imagePaths || !imagePaths.success || !imagePaths.data) return {success: false, error:null}

    if(imagePaths.data.length > 0){
      const deleteStorageResult = await this.supaStorage.deleteImages(
        imagePaths.data,
        this.productImageBucketId
      );

      if (deleteStorageResult.error) return {success: false, error:deleteStorageResult.error};
    }

    const deleteResult = await this.supabase
    .from('products')
    .delete()
    .eq('id', id);

    if (deleteResult.error) return {success: false, error:deleteResult.error};
    return {success:true, error:null};
  }

  /**
   * Inserta el producto en la tabla.
   * @param data Datos del producto.
   * @returns ID del producto insertado.
   */
  private async insertProduct(data: ProductData){
    return this.supabase
      .from(this.productsTableName)
      .insert({
        name: data.name,
        description: data.description,
        elaboration_time: data.elaborationTime,
        price: data.price,
        type: data.type
      })
      .select('id')
      .single();
  }

  /**
   * Inserta una nueva fila en la tabla productos-imágenes para relacionarlas.
   * @param productId Id del producto
   * @param uploadPayload Resultados de subida de imágenes previa.
   * @returns Resultado de operación
   */
  private async insertImagesPath(productId:number, uploadPayload:{publicUrl: string, path: string;}[]){
    const rows = uploadPayload.map((payload)=>({
      product_id: productId,
      image_path: payload.path
    }));

    return this.supabase
    .from(this.productsImagesTableName)
    .insert(rows);
  }

  /**
   * Sube las imágenes del producto a supabase storage.
   * @param photos Imágenes a subir.
   * @returns Un objeto con las subidas correctas y errónas.
   */
  private async uploadProductImages(photos: Blob[]){
    const time = Date.now();
    const uploadPromises = photos.map((photo, index)=>{
      const filename = `${time}_${index}`
      return this.supaStorage.uploadImage(this.productImageBucketId, photo, filename);
    });

    const uploadResults = await Promise.allSettled(uploadPromises);

    const failedUploads = uploadResults.filter((res)=>res.status === 'rejected');
  
    const successfulUploads = uploadResults
      .filter((res) => res.status === 'fulfilled')
      .map((res) => (res as PromiseFulfilledResult<{publicUrl: string, path: string}>).value);

    return { successfulUploads, failedUploads }

  }

}
