import { Component, inject, OnDestroy } from "@angular/core";
import { CommonModule } from "@angular/common";
import { Router } from "@angular/router";
import {
  IonContent,
  IonIcon,
  IonModal,
  ViewWillEnter,
  IonSpinner,
} from "@ionic/angular/standalone";
import { addIcons } from "ionicons";
import {
  alertCircleOutline,
  checkmarkCircleOutline,
  chatbubblesOutline,
  qrCodeOutline,
  refreshOutline,
  restaurantOutline,
  timeOutline,
} from "ionicons/icons";
import { Subscription } from "rxjs";

import { SupaAuthService } from "src/app/services/auth/supa-auth-service";
import { DiningSessionService } from "src/app/services/dining-session/dining-session-service";
import { NotificationService } from "src/app/services/notifications/notification-service";
import { OrderService } from "src/app/services/order/order-service";
import { QRManager } from "src/app/services/qr-manager/qrmanager";
import { parseAppQRPayload } from "src/app/services/qr-manager/QRPayloads";
import { SoundService } from "src/app/services/sound/sound-service";
import { UiFeedbackProcess } from "src/app/services/ui-feedback-process/ui-feedback-process";
import { WaitlistService } from "src/app/services/waitlist/waitlist-service";
import { WaitlistEntry } from "src/app/services/waitlist/WaitlistTypes";

import { PrimaryButtonComponent } from "src/app/shared/ui/primary-button/primary-button.component";
import { SecondaryButtonComponent } from "src/app/shared/ui/secondary-button/secondary-button.component";
import { SessionOrquestator } from "src/app/services/session-orquestator/session-orquestator";

@Component({
  selector: "app-cliente",
  templateUrl: "./cliente.page.html",
  styleUrls: ["./cliente.page.scss"],
  standalone: true,
  imports: [
    CommonModule,
    IonContent,
    IonIcon,
    IonModal,
    PrimaryButtonComponent,
    SecondaryButtonComponent,
    IonSpinner,
  ],
})
export class ClientePage implements ViewWillEnter, OnDestroy {
  private auth = inject(SupaAuthService);
  private waitlist = inject(WaitlistService);
  private orderService = inject(OrderService);
  private diningSessionService = inject(DiningSessionService);
  private qr = inject(QRManager);
  private feedback = inject(UiFeedbackProcess);
  private soundService = inject(SoundService);
  private notificationService = inject(NotificationService);
  private router = inject(Router);
  protected orquestator = inject(SessionOrquestator);

  protected isLoading = true;
  protected isRefreshing = false;
  protected activeEntry: WaitlistEntry | null = null;
  protected isUserWaitingLogoutModalOpen = false;
  protected isProcessingLogout = false;
  // PDF P9: el invitado puede ver encuestas previas desde la lista de espera.
  // El registrado no porque accede a ellas desde el hub al final de la cena.
  protected isGuest = false;

  private notificationSub: Subscription | null = null;

  constructor() {
    addIcons({
      alertCircleOutline,
      checkmarkCircleOutline,
      chatbubblesOutline,
      qrCodeOutline,
      refreshOutline,
      restaurantOutline,
      timeOutline,
    });
  }

  async ionViewWillEnter() {
    await this.loadActiveEntry();

    // Si llega o se toca una push relacionada con la lista de espera, refrescamos
    // el estado para no quedar pegados en 'waiting' cuando el metre ya nos asigno mesa.
    this.notificationSub?.unsubscribe();
    this.notificationSub = this.notificationService.notificationData$.subscribe(
      ({ kind }) => {
        if (kind === "table_assigned" || kind === "waitlist_new") {
          this.loadActiveEntry();
        }
      },
    );
  }

  ngOnDestroy(): void {
    this.notificationSub?.unsubscribe();
  }

  protected onIngresarPressed(): void {
    this.router.navigateByUrl("/cliente/ingresar");
  }

  protected onPreviousSurveysPressed(): void {
    this.router.navigateByUrl("/encuestas-previas");
  }

  protected async onRefreshPressed(): Promise<void> {
    if (this.isRefreshing) return;
    this.isRefreshing = true;
    await this.loadActiveEntry();
    this.isRefreshing = false;
  }

  protected async onScanTablePressed(): Promise<void> {
    if (!this.activeEntry?.assigned_table_id) return;


    const text = await this.qr.scanQR();
    const payload = parseAppQRPayload(text);

    if (!payload) {
      await this.feedback.notifyError(
        "No pudimos leer el QR. Intentalo de nuevo.",
      );
      return;
    }

    if (payload.type !== "table") {
      await this.feedback.notifyError("Ese no es un QR de mesa.");
      return;
    }

    if (payload.tableId !== this.activeEntry.assigned_table_id) {
      await this.feedback.notifyError(
        `Esa no es tu mesa. Te asignamos la mesa ${this.activeEntry.assigned_table_id}.`,
      );
      return;
    }

    // Si ya hay un pedido enviado (o más adelante aceptado/en preparación), el rescan
    // lleva a la vista de estado en lugar del menú. PDF P12: "El cliente vuelve a
    // escanear el código QR de la mesa y podrá acceder al estado de su pedido".
    // Mantenemos el spinner global tapando la pantalla durante el lookup para evitar
    // que se renderice la card "Estás en tu mesa" como intermitencia visual.
    await this.feedback.openModal();
    let destination: string;
    try {
      destination = await this.resolveScanDestination();
    } finally {
      await this.feedback.closeModal();
    }

    await this.feedback.notifySucess("Estás en tu mesa.");
    this.router.navigateByUrl(destination);
  }

  private async resolveScanDestination(): Promise<string> {
    const session = await this.auth.getSession();
    const userId = session?.user?.id;
    if (!userId) return "/cliente/menu";

    const sessionResult = await this.diningSessionService.getActiveSessionForUser(userId);
    const sessionId = sessionResult.success ? sessionResult.data?.id : null;
    if (!sessionId) return "/cliente/menu";

    const statusResult = await this.orderService.getActiveOrderStatusForSession(sessionId);
    const status = statusResult.success ? statusResult.status : null;
    // PDF P14/P19: una vez confirmado el pedido, el rescan ofrece elegir entre
    // ver el estado del pedido y acceder a los juegos. Una vez confirmada la
    // recepción (acknowledged), el hub habilita además encuesta y pedir cuenta.
    // Los estados intermedios (sent, rejected, delivered) siguen yendo directo
    // a la vista de pedido para que el cliente vea/actúe sobre el banner.
    // P21: si ya pidió la cuenta o pagó, el rescan vuelve directo a /cliente/cuenta
    // para que retome el flujo (escanear tip, pagar o esperar confirmación).
    // P22: si la mesa ya cerró, volvemos a /cliente (home) — la mesa ya está
    // liberada y la dining_session terminada.
    if (status === "bill_requested" || status === "paid") {
      return "/cliente/cuenta";
    }
    if (status === "closed") {
      return "/cliente";
    }
    if (
      status === "accepted" ||
      status === "in_progress" ||
      status === "ready" ||
      status === "acknowledged"
    ) {
      return "/cliente/hub";
    }
    if (status && status !== "draft") return "/cliente/pedido";
    return "/cliente/menu";
  }

  protected onStartChatPressed(): void {
    this.router.navigateByUrl("/cliente/chat");
  }

  protected async onLogoutPressed(): Promise<void> {
    console.warn("Se pidió cerrar sesión.");
    try {
      const session = await this.auth.getSession();
      const user = session?.user;

      if (!user) throw new Error("Sesión inexistente!");

      if (this.activeEntry?.status === "waiting") {
        this.isUserWaitingLogoutModalOpen = true;
        return;
      }

      if (this.activeEntry?.status === "assigned") {
        await this.feedback.notifyError(
          `No podés cerrar sesión ahora. La mesa ${this.activeEntry.assigned_table_id} ya te fué asignada. Si realmente necesitás salir contactá al metre.`,
        );
        return;
      }

      await this.performLogout();
    } catch (error) {
      console.error("No se pudo cerrar sesion:", error);
      await this.feedback.closeModal();
    }
  }

  protected onCloseGuestWaitingLogoutModal(): void {
    if (this.isProcessingLogout) return;
    this.isUserWaitingLogoutModalOpen = false;
  }

  protected async onConfirmGuestWaitingLogout(): Promise<void> {
    if (!this.activeEntry || this.isProcessingLogout) return;

    this.isProcessingLogout = true;

    try {
      await this.feedback.openModal();
      const cancelResult = await this.waitlist.cancelOwnEntry(
        this.activeEntry.id,
      );

      if (!cancelResult.success) {
        await this.feedback.notifyError(
          "No pudimos sacarte de la lista de espera. Intentalo de nuevo.",
        );
        return;
      }

      this.activeEntry = null;
      this.isUserWaitingLogoutModalOpen = false;
      await this.feedback.closeModal();
      await this.performLogout();
    } catch (error) {
      console.error("No se pudo cancelar la espera y cerrar sesion:", error);
      await this.feedback.closeModal();
    } finally {
      this.isProcessingLogout = false;
    }
  }

  private async performLogout(): Promise<void> {
    this.soundService.playShutdownSound();
    await this.feedback.openModal();
    await this.auth.logOut();
    await this.feedback.closeModal();
    this.router.navigate(["/login"]);
  }

  private async loadActiveEntry(): Promise<void> {
    this.isLoading = true;
    await this.feedback.openModal();

    try {
      const session = await this.auth.getSession();
      const user = session?.user;
      if (!user) {
        this.activeEntry = null;
        this.isGuest = false;
        return;
      }

      this.isGuest = !!user.is_anonymous;
      const params = user.is_anonymous
        ? { guestId: user.id }
        : { clientId: user.id };

      const result = await this.waitlist.getMyActiveEntry(params);
      this.activeEntry = result.data;
    } finally {
      await this.feedback.closeModal();
      this.isLoading = false;
    }
  }
}
