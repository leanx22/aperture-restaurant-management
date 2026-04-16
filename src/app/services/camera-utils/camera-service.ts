import { Injectable } from '@angular/core';
import { Camera, CameraResultType, CameraSource } from '@capacitor/camera';

@Injectable({
  providedIn: 'root',
})
export class CameraService {
  
  //NO guarda las imágenes en la galeria del usuario! En caso de que se necesite hay que poner permisos en el android manifest.
  async takePicture(): Promise<string | null> {
    try {
      const image = await Camera.getPhoto({
        quality: 90,
        allowEditing: false,
        resultType: CameraResultType.DataUrl,
        source: CameraSource.Prompt //Promt pregunta si sacar la foto en el momento o elegir de la galeria
      });

      return image?.dataUrl ?? null;

    } catch (error) {
      console.error('Error al tomar foto:', error);
      return null;
    }
  }

  //Parsea la foto de takePicture a binario para poder ser subida al storage de supabase.
  //Si molesta acá se puede pasar a alguna ruta de utils.
  base64ToBlob(base64: string): Blob{
  const byteString = atob(base64.split(',')[1]);
    const mimeString = base64.split(',')[0].split(':')[1].split(';')[0];
    const ab = new ArrayBuffer(byteString.length);
    const ia = new Uint8Array(ab);
    
    for (let i = 0; i < byteString.length; i++) {
      ia[i] = byteString.charCodeAt(i);
    }
    
    return new Blob([ab], { type: mimeString });
  }
}
