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
    console.log("[WaiterService] Llamando a get_best_available_waiter...");
    const { data, error } = await this.supabase.rpc(
      "get_best_available_waiter", //Al ser una query compleja, creé una función en supabase.
    );

    console.log("[WaiterService] RPC respondió:", { data, error });

    if (error) {
      console.error("[WaiterService] Error del RPC:", error);
      throw new Error("Ocurrió un error al obtener el mozo.");
    }

    if (!data) {
      console.warn("[WaiterService] waiterId es falsy:", data);
      return null;
    }

    console.log("[WaiterService] Valor devuelto será:", data);
    return data as string;
  }
}
