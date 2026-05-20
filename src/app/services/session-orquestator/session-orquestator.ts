import { inject, Injectable, signal } from "@angular/core";
import { SUPABASE_CLIENT } from "src/app/tokens/supabase/supabase.token";
import { DiningSessionService } from "../dining-session/dining-session-service";
import { TableService } from "../supabase/table-management/table-service";
import {
  DiningSession,
  NewSessionPayload,
} from "../dining-session/SessionTypes";
import { WaiterService } from "../waiter/waiter-service";

@Injectable({
  providedIn: "root",
})
export class SessionOrquestator {
  private supabase = inject(SUPABASE_CLIENT);
  private diningSessionService = inject(DiningSessionService);
  private tableService = inject(TableService);
  private waiterService = inject(WaiterService);

  public assigningWaiterSignal = signal<boolean>(false);

  /**
   * Intenta crear una nueva 'dinning session' con los datos recibidos.
   * Realiza validaciones básicas.
   * @param newSessionData Datos de la nueva sesión a crear.
   * @returns El ID de la nueva sesión en caso de exito. Throw Error en caso de cualquier error.
   */
  async startNewSession(newSessionData: NewSessionPayload): Promise<string> {
    let client_id = newSessionData.client_id;
    let guest_id = newSessionData.guest_id;

    if (client_id == null && guest_id == null) {
      throw new Error("Alguien debe sentarse en la mesa...");
    }

    if (client_id == "") client_id = null;
    if (guest_id == "") guest_id = null;

    if (client_id != null && guest_id != null) {
      throw new Error(
        "Se tiene ID de cliente e ID de invitado al mismo tiempo!",
      );
    }

    const { data: selectedTableInfo, success } =
      await this.tableService.getTableInfoById(newSessionData.table_id);
    if (!success || !selectedTableInfo) {
      throw new Error(
        "No se pudo obtener la información de la mesa seleccionada.",
      );
    }

    console.log(selectedTableInfo);
    if (selectedTableInfo.table_state_type === "occupied") {
      throw new Error("La mesa seleccionada no está disponible.");
    }

    const sessionCreationResult = await this.diningSessionService.createSession(
      newSessionData,
    );
    if (!sessionCreationResult.success || !sessionCreationResult.sessionId) {
      throw new Error("No se pudo crear la sesión!");
    }

    const changeTableStatusResult = await this.tableService.setTableState(
      newSessionData.table_id,
      "waiting",
    );
    if (changeTableStatusResult.success) {
      this.autoAssignWaiter(sessionCreationResult.sessionId);
      return sessionCreationResult.sessionId;
    }

    const deleteSessionResult =
      await this.diningSessionService.hardDeleteSession(
        sessionCreationResult.sessionId,
      );
    if (!deleteSessionResult.success) {
      throw new Error(
        "No se pudo cambiar el estado de la mesa, y la sesión NO pudo ser eliminada.",
      );
    }
    throw new Error(
      "No se pudo cambiar el estado de la mesa. La sesión fue eliminada.",
    );
  }

  /**
   * Termina la 'dining session' en curso mediante su ID.
   * Actualiza el estado de la mesa.
   * @param sessionId Sesión a finalizar
   * @returns Nada, pero hace throw si se presentan errores.
   */
  async endOngoingSession(sessionId: string): Promise<void> {
    const endSessionResult = await this.diningSessionService.endSession(
      sessionId,
    );
    if (!endSessionResult.success) {
      throw new Error("No se pudo terminar la dining session.");
    }

    const { data: sessionData, success } =
      await this.diningSessionService.getSessionById(sessionId);
    if (!success || !sessionData) {
      throw new Error(
        "Sesión finalizada, pero no se pudo obtener los datos para liberar la mesa.",
      );
    }

    const changeTableStatusResult = await this.tableService.setTableState(
      sessionData.table_id,
      "available",
    );
    if (!changeTableStatusResult.success) {
      throw new Error("Error al liberar la mesa.");
    }
  }

  /**
   * Busca y establece un mozo de forma automática a la sesión indicada.
   * @param sessionId ID de la sesión a la que se le quiere buscar un mozo.
   * @returns THROW ERROR en caso de error interno, validación o falta de mozos |
   * Información completa y actualizada de la sesión.
   */
  async setSessionWaiter(sessionId: string): Promise<DiningSession> {
    const sessionData = await this.diningSessionService.getSessionById(
      sessionId,
    );

    if (!sessionData.success) {
      throw new Error(
        "La sesión a la que se quiere asignar un mozo no existe!",
      );
    }

    if (sessionData.data?.ended_at) {
      throw new Error(
        "La sesión a la que se quiere asignar un mozo ya terminó!",
      );
    }

    if (sessionData.data?.waiter_id) {
      throw new Error(
        "La sesión a la que se quiere asignar un mozo ya tiene uno asignado!",
      );
    }

    const waiterId = await this.waiterService.getBestAvailableWaiter();
    if (!waiterId) {
      throw new Error("No hay mozos disponibles!");
    }

    const result = await this.diningSessionService.updateSessionWaiter(
      sessionId,
      waiterId,
    );

    if (!result.success || !result.data) {
      throw new Error(
        "Ocurrió un error al asignar el mozo en la base de datos.",
      );
    }

    return result.data;
  }

  private async autoAssignWaiter(sessionId: string) {
    try {
      this.assigningWaiterSignal.set(true);
      await this.setSessionWaiter(sessionId);
    } catch (error: any) {
      if (error.message === "No hay mozos disponibles!") {
        console.log("[Orquestator] No hay mozos. Reintentando en 30s.");
        setTimeout(() => {
          this.autoAssignWaiter(sessionId);
        }, 30000);
      } else {
        console.error(
          "Error en la búsqueda automática de mozo: ",
          error.message,
        );
      }
    } finally {
      this.assigningWaiterSignal.set(false);
    }
  }

  //getPendingSessions

  //callWaiter

  //...
}
