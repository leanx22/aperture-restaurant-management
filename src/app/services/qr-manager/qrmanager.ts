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

    } catch (e: any) {
      alert(e); 

      return null;
    }
  }
}
