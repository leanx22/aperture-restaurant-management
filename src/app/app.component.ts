import { Component } from '@angular/core';
import { IonApp, IonRouterOutlet } from '@ionic/angular/standalone';
import { environment } from 'src/environments/environment';
import OneSignal from 'onesignal-cordova-plugin';

@Component({
  selector: 'app-root',
  templateUrl: 'app.component.html',
  imports: [IonApp, IonRouterOutlet],
})
export class AppComponent {
  constructor() {
    
    //OneSignal.Debug.setLogLevel(6); //Para ver logs y debuguear
    OneSignal.initialize(environment.oneSignalAppId);

    OneSignal.Notifications.requestPermission(false).then((accepted: boolean)=>{
      console.log("El usuario aceptó el envío de notificaciones: "+accepted);
    })
  }

}
