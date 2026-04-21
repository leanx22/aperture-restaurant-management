import { inject, Injectable } from '@angular/core';
import { Platform } from '@ionic/angular/standalone';
import { environment } from 'src/environments/environment';
import OneSignal from 'onesignal-cordova-plugin';


@Injectable({
  providedIn: 'root',
})
export class NotificationService {
  
  private platform = inject(Platform);

  /**
   * Inicializa el servicio de OneSignal.
   * Tener en cuenta que no va a estar disponible en la plataforma web (ionic serve).
   * @returns Nada
   */
  async initializeNotifications(){
    if(!(this.platform.is('capacitor') || this.platform.is('cordova'))) {
      console.error("Se detectó que la app NO está corriendo en Android (capacitor). Las notificaciones push sólo funciona en dispositivos móviles!");
      return;
    }
    
    if(environment.oneSignalAppId == null || environment.oneSignalAppId == ""){
      throw new Error("Asegurate que tengas definido el 'oneSignalAppId' en el archivo environment.");
    }
    
    //OneSignal.Debug.setLogLevel(6); //Para ver logs y debuguear
    OneSignal.initialize(environment.oneSignalAppId);

    console.log("OneSignal inicializado correctamente.");
  }

  /**
   * Solicita al usuario los permisos necesarios para enviar notificaciones.
   * Si el usuario ya negó los permisos con anterioridad, se va a abrir las configuraciones del
   * dispositivo para que las active de forma manual.
   * @returns Verdadero si los permisos son concedidos. Falso en caso contrario.
   */
  async requestNotificationPermission():Promise<boolean>{
    if (!(this.platform.is('capacitor') || this.platform.is('cordova'))) {
      return false;
    }

    const hasPermission = await OneSignal.Notifications.getPermissionAsync();
    if(hasPermission) return true;
    
    const canRequestPermission = await OneSignal.Notifications.canRequestPermission();
    if(!canRequestPermission){
      console.warn("El usuario ya negó los permisos con anterioridad. Se va a abrir las configuraciones del dispositivo.");
      const accepted = await OneSignal.Notifications.requestPermission(true);
      return accepted;
    }
    
    console.warn("El usuario no tiene permisos. Se le van a solicitar por primera vez.");
    const accepted = await OneSignal.Notifications.requestPermission(false);
    return accepted;
  }

  /**
   * Le notifica a OneSignal qué usuario está activo y le agrega una tag con su rol. Esto permite
   * que reciba notificaciones correspondientes a su rol.
   * Se utiliza luego de hacer login en supabase.
   * @param userId Identificador único del usuario en supabase (id, uuid, dni, etc).
   * @param role Rol del usuario. (Deberíamos hacerlo un Type)
   * @returns Nada
   */
  bindUser(userId: string, role: string){
    if(!(this.platform.is('capacitor') || this.platform.is('cordova')))return;
    OneSignal.login(userId);
    OneSignal.User.addTag('role', role);
  }

  /**
   * Cierra la sesión del usuario en OneSignal.
   * Siempre debe llamarse cuando el usuario cierre sesión en la aplicación.
   * @returns Nada
   */
  unbindUser(){
    if(!(this.platform.is('capacitor') || this.platform.is('cordova')))return;
    OneSignal.logout();
    console.log("Sesión de OneSignal cerrada");
  }

}
