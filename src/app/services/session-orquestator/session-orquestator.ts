import { inject, Injectable } from '@angular/core';
import { SUPABASE_CLIENT } from 'src/app/tokens/supabase/supabase.token';
import { DiningSessionService } from '../dining-session/dining-session-service';
import { TableService } from '../supabase/table-management/table-service';
import { NewSessionPayload } from '../dining-session/SessionTypes';

@Injectable({
  providedIn: 'root',
})
export class SessionOrquestator {
  private supabase = inject(SUPABASE_CLIENT);
  private diningSessionService = inject(DiningSessionService);
  private tableService = inject(TableService);

  /**
   * Intenta crear una nueva 'dinning session' con los datos recibidos.
   * Realiza validaciones básicas.
   * @param newSessionData Datos de la nueva sesión a crear.
   * @returns El ID de la nueva sesión en caso de exito. Throw Error en caso de cualquier error.
   */
  async startNewSession(newSessionData: NewSessionPayload): Promise<string>{
    let client_id = newSessionData.client_id;
    let guest_id = newSessionData.guest_id;

    if(client_id == null && guest_id == null){
      throw new Error("Alguien debe sentarse en la mesa...");
    }

    if(client_id == "") client_id = null;
    if(guest_id == "") guest_id = null;

    if(client_id != null && guest_id != null){
      throw new Error("Se tiene ID de cliente e ID de invitado al mismo tiempo!");
    }

    const {data:selectedTableInfo, success} = await this.tableService.getTableInfoById(newSessionData.table_id);
    if(!success || !selectedTableInfo){
      throw new Error("No se pudo obtener la información de la mesa seleccionada.");
    }

    if(selectedTableInfo.table_state_type != 'available'){
      throw new Error("La mesa seleccionada no está disponible.");
    }

    const sessionCreationResult = await this.diningSessionService.createSession(newSessionData);
    if(!sessionCreationResult.success || !sessionCreationResult.sessionId){
      throw new Error("No se pudo crear la sesión!");
    }

    const changeTableStatusResult = await this.tableService.setTableState(newSessionData.table_id, 'waiting');
    if(changeTableStatusResult.success){
      return sessionCreationResult.sessionId;
    }

    const deleteSessionResult = await this.diningSessionService.hardDeleteSession(sessionCreationResult.sessionId);
    if(!deleteSessionResult.success){
      throw new Error("No se pudo cambiar el estado de la mesa, y la sesión NO pudo ser eliminada.");
    }
    throw new Error("No se pudo cambiar el estado de la mesa. La sesión fue eliminada.");
  }

  /**
   * Termina la 'dining session' en curso mediante su ID.
   * Actualiza el estado de la mesa.
   * @param sessionId Sesión a finalizar
   * @returns Nada, pero hace throw si se presentan errores.
   */
  async endOngoingSession(sessionId: string): Promise<void>{
    const endSessionResult = await this.diningSessionService.endSession(sessionId);
    if(!endSessionResult.success){
      throw new Error("No se pudo terminar la dining session.");
    }

    const {data:sessionData, success} = await this.diningSessionService.getSessionById(sessionId);
    if(!success || !sessionData)
    {
      throw new Error("Sesión finalizada, pero no se pudo obtener los datos para liberar la mesa.");
    }
    
    const changeTableStatusResult = await this.tableService.setTableState(sessionData.table_id, 'available');
    if(!changeTableStatusResult.success){
      throw new Error("Error al liberar la mesa.");
    }
  }

  //setSessionWaiter

  //getPendingSessions

  //callWaiter

  //...

}
