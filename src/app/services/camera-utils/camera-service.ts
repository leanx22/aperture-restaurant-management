import { Injectable } from '@angular/core';
import { Camera, MediaTypeSelection } from '@capacitor/camera';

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

  async pickImagesFromGallery(limit: number = 3, allowMultipleSelection: boolean = true):Promise<{blob: Blob, format:string}[]>{
    try{
      const { results } = await Camera.chooseFromGallery({
        mediaType: MediaTypeSelection.Photo,
        allowMultipleSelection: allowMultipleSelection,
        limit: limit,
        includeMetadata: true
      });

      const validImages = results.filter(img => img && img.webPath);

      const imagePromises = validImages.map(async (image)=>{
        const blob = await this.urlToBlob(image.webPath!);
        const format = image.metadata?.format || 'jpeg';
        return {blob, format};
      });

      const images = await Promise.all(imagePromises);
      return images;
    }catch(e){
      const error = e as any;
      const message = error.code ? `[${error.code}] ${error.message}` : error.message;
      console.error('pickImagesFromGallery failed:', message);
      return [];
    }
  }

  private async urlToBlob(webPath: string): Promise<Blob> {
    const response = await fetch(webPath);
    return await response.blob();
  }

}
