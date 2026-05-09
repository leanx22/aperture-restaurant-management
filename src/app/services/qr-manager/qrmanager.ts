import { Injectable } from '@angular/core';
import { BarcodeScannerScreenConfiguration, ScanbotBarcode, ScanbotBarcodeSDK, SdkConfiguration, SingleScanningMode } from 'capacitor-plugin-scanbot-barcode-scanner-sdk';

@Injectable({
  providedIn: 'root',
})
export class QRManager {
  
  async scanQR() : Promise<string | null> {
    try {
      await ScanbotBarcodeSDK
      .initialize(new SdkConfiguration({ licenseKey: '' }))
      .then((result) => console.log(result))
      .catch((err) => console.log(err));


      const config = new BarcodeScannerScreenConfiguration();
      config.useCase = new SingleScanningMode();
      const result = await ScanbotBarcode.startScanner(config);

      if (result.status == 'OK') {
          return result.data.items[0].barcode.text
      }

      return null;

    } catch (e) {
      console.error('Error en scanQR:', e);
      return null;
    }
  }

  // Ejemplo practico para generar qr:

  // import { QRCodeComponent } from "angularx-qrcode";

  // public myAngularxQrCode: string = "";

  // Agregar a dependencias -> QRCodeComponent

  // constructor () {
  //   // assign a value
  //   this.myAngularxQrCode = 'Your QR code data string';
  // }

  // <qrcode [qrdata]="myAngularxQrCode" [width]="256" [errorCorrectionLevel]="'M'"></qrcode>



}
