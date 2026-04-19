import { Injectable } from '@angular/core';
import { Camera, MediaTypeSelection } from '@capacitor/camera';
import { Device } from '@capacitor/device';

@Injectable({
  providedIn: 'root',
})
export class CameraService {
  
  async takePicture(): Promise<{blob: Blob, format: string} | null> {
    try {
      const result = await Camera.takePhoto({
        quality: 60,
        includeMetadata: true
      });

      if(result && result.webPath){
        const blob = await this.urlToBlob(result.webPath);
        const format = result.metadata?.format || 'jpeg';
        return {blob, format};
      }
      return null;
    }catch(e){
      const error = e as any;
      const message = error.code ? `[${error.code}] ${error.message}` : error.message;
      console.error('takePhoto failed:', message);
      return null;
    }
  }

  /** Función que permite seleccionar imágenes desde la galeria del dispositivo.
   * (Para android 10, se hace uso de una función deprecada [pickImages] para que la app no crashee).
   * @param limit Cantidad máxima de fotos a seleccionar
   * @param allowMultipleSelection Si se permite seleccionar más de una foto. Por defecto es true.
   * @returns Lista de imágenes en formato binario (blob) junto con su formato. Un array vacío en caso de error.
   */
  async pickImagesFromGallery(limit: number = 3, allowMultipleSelection: boolean = true):Promise<{blob: Blob, format:string}[]>{
    try{
      const deviceInfo = await Device.getInfo();
      let validImages: any[] = [];

      if(deviceInfo.platform == 'android' && deviceInfo.osVersion.startsWith('10')){
        const result = await Camera.pickImages({
          quality: 60,
          limit: limit
        });
        validImages = result.photos.filter(img => img && img.webPath);
      }else{
        const { results } = await Camera.chooseFromGallery({
          mediaType: MediaTypeSelection.Photo,
          quality: 60,
          allowMultipleSelection: allowMultipleSelection,
          limit: limit,
          includeMetadata: false
        });
        validImages = results.filter(img => img && img.webPath);
      }

      const imagePromises = validImages.map(async (image)=>{
        const blob = await this.urlToBlob(image.webPath!);
        const format = image.format || image.metadata?.format || 'jpeg';
        return {blob, format};
      });
      
      return await Promise.all(imagePromises);

    }catch(e){
      const error = e as any;
      const message = error.code ? `[${error.code}] ${error.message}` : error.message;
      console.error('pickImagesFromGallery failed:', message);
      return [];
    }
  }

  private async urlToBlob(webPath: string): Promise<Blob> {
    console.log("VOY A HACER UN URLTOBLOB!");
    const response = await fetch(webPath);
    console.log("TERMINE EL URLTOBLOB!");
    return await response.blob();
  }

}
