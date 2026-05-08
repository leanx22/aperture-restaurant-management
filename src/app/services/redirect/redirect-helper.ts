import { Injectable } from '@angular/core';

@Injectable({
  providedIn: 'root',
})
export class RedirectHelper {
  
  /**
   * Obtiene la ruta principal del usuario dependiendo de su rol
   * @param role Rol del usuario
   * @returns Ruta que le pertenece.
   */
 getRouteByRole(role: string): string {
    switch (role) {
      case 'admin':
      case 'supervisor':
        return '/admin';
      case 'metre':
        return '/metre';
      case 'mozo':
        return '/mozo';
      case 'cocinero':
        return '/cocinero';
      case 'cantinero':
        return '/cantinero';
      case 'cliente':
        return '/cliente'
      case 'invitado':
        return '/cliente'
      default:
        console.error("Este rol no tiene ruta principal!");
        throw new Error("Rol sin ruta.");
    }
  }

}
