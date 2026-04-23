import { inject, Injectable } from '@angular/core';
import { SUPABASE_CLIENT } from 'src/app/tokens/supabase/supabase.token';

@Injectable({
  providedIn: 'root',
})
export class SupaStorageService {
  private supabase = inject(SUPABASE_CLIENT);

  /**
   * Sube una imagen a supabase
   * @param bucket  bucket ID donde se sube la imagen.
   * @param photoB64 La imagen en formato Base64
   * @param filename nombre con el que se guarda el archivo.
   * @returns Resultado de la operación.
   */
  async uploadImage(bucket:string, photo: Blob, filename: string):Promise<{publicUrl:string, path:string}>{
    const uploadResult = await this.supabase.storage
      .from(bucket)
      .upload(filename,photo);
    
    if(uploadResult.error){
      throw uploadResult.error;
    }
    
    const urlResponse = this.supabase.storage
      .from(bucket)
      .getPublicUrl(filename);

    return {
      publicUrl: urlResponse.data.publicUrl,
      path: filename
    };
  }

  /**
   * Sube múltiple imágenes a supabase de forma asíncrona. Si una imagen falla, el resto se sube igual.
   * @param bucket El ID del bucket donde se sube la imagen.
   * @param photos Array de imágenes en formato base64.
   * @param filenamePrefix Prefijo del filename, se le agregará fecha e indice de forma automática. Resultado: [filenamePrefix]_fecha_indice
   * @returns Array de resultados.
   */
  async uploadMultipleImages(bucket: string, photos: Blob[], filenamePrefix:string):Promise<{publicUrl:string, path:string}[]>{
    let filename = `${filenamePrefix}_${Date.now()}`;
    const uploadPromises = photos.map((photo, index) =>
      this.uploadImage(bucket, photo, `${filename}_${index}`)
    );
    return Promise.all(uploadPromises);
  }
  
  /**
   * Elimina una o varias imágenes de supabase storage.
   * @param imagePaths El o los paths de las imagenes a eliminar
   * @param bucket BucketID donde se buscan las imagenes a eliminar.
   */
  async deleteImages(imagePaths: string[], bucket: string){
    return await this.supabase.storage
      .from(bucket)
      .remove(imagePaths);
  }
  
  async getUrlFromPath(bucket:string, path:string){
    return this.supabase.storage.from(bucket).getPublicUrl(path);
  }
}
