import { inject, Injectable, NgZone } from '@angular/core';
import { Platform } from '@ionic/angular/standalone';
import { environment } from 'src/environments/environment';
import OneSignal from 'onesignal-cordova-plugin';
import { Observable, Subject } from 'rxjs';

export interface NotificationDataEvent {
  kind: string;
  data: Record<string, unknown>;
  source: 'foreground' | 'click';
}

@Injectable({
  providedIn: 'root',
})
export class NotificationService {

  private platform = inject(Platform);
  private zone = inject(NgZone);

  private notificationDataSubject = new Subject<NotificationDataEvent>();
  /**
   * Stream de eventos cuando llega o se toca una push con `additionalData.kind`.
   * Las pantallas pueden suscribirse para reaccionar (ej: refrescar estado).
   */
  public readonly notificationData$: Observable<NotificationDataEvent> = this.notificationDataSubject.asObservable();

  /**
   * Inicializa el servicio de OneSignal.
   * Tener en cuenta que no va a estar disponible en la plataforma web (ionic serve).
   * @returns Nada
   */
  initializeNotifications() {
    if (!(this.platform.is('capacitor') || this.platform.is('cordova'))) {
      console.error("Se detectó que la app NO está corriendo en Android (capacitor). Las notificaciones push sólo funciona en dispositivos móviles!");
      return;
    }

    if (environment.oneSignalAppId == null || environment.oneSignalAppId == "") {
      throw new Error("Asegurate que tengas definido el 'oneSignalAppId' en el archivo environment.");
    }

    //OneSignal.Debug.setLogLevel(6); //Para ver logs y debuguear
    OneSignal.initialize(environment.oneSignalAppId);

    this.registerEventListeners();

    console.log("OneSignal inicializado correctamente.");
  }

  /**
   * Engancha los listeners de OneSignal y reemite los eventos relevantes via notificationData$.
   * - foregroundWillDisplay: la push llega con la app abierta. Emitimos sin bloquear el display.
   * - click: el usuario toco la notificacion (en background o sobre la app abierta). Emitimos
   *   para que la pantalla activa pueda reaccionar (ej: refrescar). No navegamos automaticamente
   *   porque cada pantalla decide que hacer con su `kind`.
   */
  private registerEventListeners() {
    const emit = (source: NotificationDataEvent['source'], event: unknown) => {
      const additionalData = (event as { notification?: { additionalData?: unknown } } | null)?.notification?.additionalData;
      if (!additionalData || typeof additionalData !== 'object') return;
      const data = additionalData as Record<string, unknown>;
      const kind = typeof data['kind'] === 'string' ? (data['kind'] as string) : null;
      if (!kind) return;
      // Forzamos zone.run para que los subscribers que disparen async fetches mantengan
      // a Angular adentro de NgZone y se aplique change detection al finalizar el await.
      // Sin esto, la pantalla pinta el primer setState (ej: isLoading=true) pero no el final.
      this.zone.run(() => this.notificationDataSubject.next({ kind, data, source }));
    };

    OneSignal.Notifications.addEventListener('foregroundWillDisplay', (event) => emit('foreground', event));
    OneSignal.Notifications.addEventListener('click', (event) => emit('click', event));
  }

  /**
   * Solicita al usuario los permisos necesarios para enviar notificaciones.
   * El usuario puede negar los permisos hasta un máximo de 2 veces, luego android BLOQUEA
   * a la aplicación evitando que vuelva a salir el promt de permisos. Si este es el caso, se deberá conceder el permiso manualmente desde
   * las configuraciones de android.
   * @returns Verdadero si los permisos son concedidos o ya fueron aceptados con anterioridad. Falso en caso contrario.
   */
  async requestNotificationPermission(): Promise<boolean> {
    if (!(this.platform.is('capacitor') || this.platform.is('cordova'))) {
      return true;
    }

    // Verificar si ya tiene permisos
    const alreadyGranted = await OneSignal.Notifications.getPermissionAsync();
    if (alreadyGranted) {
      console.log("El permiso de notificaciones ya está otorgado.");
      return true;
    }

    // canRequestPermission() en Android siempre devuelve true (bug conocido).
    // requestPermission(true) se encarga internamente de abrir Settings
    // si el sistema ya no puede mostrar el prompt nativo.
    const accepted = await OneSignal.Notifications.requestPermission(true);

    if (!accepted) {
      console.warn("El usuario denegó el permiso de notificaciones.");
    }

    return accepted;
  }

  async hasPermissions(): Promise<boolean> {
    if (!(this.platform.is('capacitor') || this.platform.is('cordova'))) {
      return true;
    }
    return OneSignal.Notifications.getPermissionAsync();
  }

  /**
   * Le notifica a OneSignal qué usuario está activo y le agrega una tag con su rol. Esto permite
   * que reciba notificaciones correspondientes a su rol.
   * Se utiliza luego de hacer login en supabase.
   * @param userId Identificador único del usuario en supabase (id, uuid, dni, etc).
   * @param role Rol del usuario. (Deberíamos hacerlo un Type)
   * @returns Nada
   */
  bindUser(userId: string, role: string) {
    if (!(this.platform.is('capacitor') || this.platform.is('cordova'))) return;
    OneSignal.login(userId);
    OneSignal.User.addTag('role', role);
    console.log("Se hizo LOGIN en oneSignal con el id: "+userId);
    console.log("Se hizo bind en oneSignal con el rol: "+role);
  }

  /**
   * Cierra la sesión del usuario en OneSignal.
   * Siempre debe llamarse cuando el usuario cierre sesión en la aplicación.
   * @returns Nada
   */
  unbindUser() {
    if (!(this.platform.is('capacitor') || this.platform.is('cordova'))) return;
    OneSignal.logout();
    console.log("Sesión de OneSignal cerrada");
  }

/**
   * Obtiene el ID del usuario logueado actualmente en OneSignal.
   * Al ser el plugin de Cordova, este método es asíncrono.
   * @returns Una promesa con el ID externo del usuario o undefined si no está logueado.
   */
  async getExternalUserId(): Promise<string | undefined> {
    if (!(this.platform.is('capacitor') || this.platform.is('cordova'))) {
      return undefined;
    }
    try {
      const externalId = await OneSignal.User.getExternalId();
      return externalId || undefined;
    } catch (error) {
      console.error("Error al obtener el externalId de OneSignal:", error);
      return undefined;
    }
  }

  /**
   * Verifica de forma asíncrona si el usuario ya está logueado en OneSignal.
   * @returns Promesa que resuelve a verdadero si hay un ID de usuario vinculado.
   */
  async isUserLoggedIn(): Promise<boolean> {
    const externalId = await this.getExternalUserId();
    return externalId != null && externalId !== '';
  }
}
