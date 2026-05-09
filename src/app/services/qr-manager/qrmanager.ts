import { Injectable } from '@angular/core';
import { BarcodeFormat, BarcodeScanner } from '@capacitor-mlkit/barcode-scanning';

@Injectable({
  providedIn: 'root',
})
export class QRManager {

  /**
   * Abre el scanner de Google ML Kit y devuelve el texto del primer codigo
   * leido. Acepta QR_CODE (payloads de la app: restaurant_entry, table) y
   * PDF417 (DNI argentino, formato @-separado).
   *
   * Si el usuario cancela el scan o no se lee ningun codigo, devuelve null.
   * Cualquier excepcion se logguea y devuelve null para que el caller decida
   * el feedback (toast, etc.).
   */
  async scanQR(): Promise<string | null> {
    try {
      const { barcodes } = await BarcodeScanner.scan({
        formats: [BarcodeFormat.QrCode, BarcodeFormat.Pdf417],
      });
      return barcodes[0]?.rawValue ?? null;
    } catch (e) {
      console.error('Error en scanQR:', e);
      return null;
    }
  }
}
