import { inject, Injectable } from "@angular/core";
import { SUPABASE_CLIENT } from "src/app/tokens/supabase/supabase.token";

@Injectable({
  providedIn: "root",
})
export class WaiterService {
  private readonly supabase = inject(SUPABASE_CLIENT);

  /**
   * Busca el mozo que esté atendiendo la menor cantidad de mesas.
   * Cada mozo no puede atender más de 3 mesas!
   * @returns UID del mozo o NULL si no hay mozo disponible. THROW en caso de error de SUPABASE.
   */
  public async getBestAvailableWaiter(): Promise<string | null> {
    const { data: waiterId, error } = await this.supabase.rpc(
      "get_best_available_waiter", //Al ser una query compleja, creé una función en supabase.
    );

    if (error) {
      throw new Error("Ocurrió un error al obtener el mozo.");
    }

    if (!waiterId) return null;

    return waiterId.waiter_id;
  }
}
