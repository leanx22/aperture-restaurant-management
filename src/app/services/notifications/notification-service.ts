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
  initializeNotifications(){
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
   * El usuario puede negar los permisos hasta un máximo de 2 veces, luego android BLOQUEA
   * a la aplicación evitando que vuelva a salir el promt de permisos. Si este es el caso, se deberá conceder el permiso manualmente desde
   * las configuraciones de android.
   * @returns Verdadero si los permisos son concedidos o ya fueron aceptados con anterioridad. Falso en caso contrario.
   */
  async requestNotificationPermission():Promise<boolean>{
    if (!(this.platform.is('capacitor') || this.platform.is('cordova'))) {
      return false;
    }
    
    let accepted = await OneSignal.Notifications.getPermissionAsync();
    if(accepted){
      console.log("El permiso de notificaciones ya está otorgado.");
      return accepted;
    }

    const canRequestPermission = await OneSignal.Notifications.canRequestPermission();
    if(canRequestPermission){
      accepted = await OneSignal.Notifications.requestPermission(false);
    }else{
      console.error("El usuario ya negó muchas veces el permiso. Se debe activar desde configuración del sistema.");
      accepted = await OneSignal.Notifications.requestPermission(true);
    }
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
