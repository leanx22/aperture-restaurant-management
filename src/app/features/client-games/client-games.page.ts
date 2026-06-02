import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { IonContent } from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { cutOutline, lockClosedOutline, repeatOutline, swapVerticalOutline } from 'ionicons/icons';
import { BrandBackHeaderComponent } from 'src/app/shared/ui/brand-back-header/brand-back-header.component';
import { UiFeedbackProcess } from 'src/app/services/ui-feedback-process/ui-feedback-process';
import { SupaAuthService } from 'src/app/services/auth/supa-auth-service';
import { ActionTileComponent } from "src/app/shared/ui/action-tile/action-tile.component";
import { OrderService, DiscountStatus, GameAttempt } from 'src/app/services/order/order-service';
import { DiningSessionService } from 'src/app/services/dining-session/dining-session-service';

export type GameId = 'mayor-menor' | 'piedra-papel-tijera' | 'simon-dice';
export type DbGameId = 'higher-lower' | 'rock-paper-scissors' | 'simon-says';

@Component({
  selector: 'app-client-games',
  templateUrl: './client-games.page.html',
  styleUrls: ['./client-games.page.scss'],
  standalone: true,
  imports: [CommonModule, IonContent, BrandBackHeaderComponent, ActionTileComponent],
})
export class ClientGamesPage { 
  private router = inject(Router);
  private modalService = inject(UiFeedbackProcess);
  private auth = inject(SupaAuthService);
  private orderService = inject(OrderService);
  private diningSessionService = inject(DiningSessionService);

  protected playedGames = signal<GameAttempt[]>([]);
  protected role = signal<string>('');

  constructor() {
    addIcons({ swapVerticalOutline, cutOutline, repeatOutline, lockClosedOutline });
  }

  async ionViewWillEnter() {
    await this.modalService.openModal();
    
    try {
      const r = await this.auth.getUserRole();
      if (r === 'cliente') {
        this.role.set(r);
        const sessionId = await this.resolveSessionId();
        
        if (sessionId) {
          const result = await this.orderService.getActiveOrderForSession(sessionId);
          
          if (result.success && result.order) {
            let discountData = result.order.discount;

            if (typeof discountData === 'string') {
              try {
                discountData = JSON.parse(discountData);
              } catch {
                discountData = null;
              }
            }

            if (Array.isArray(discountData)) {
              this.playedGames.set(discountData as GameAttempt[]);
            } else {
              this.playedGames.set([]);
            }
          }
        }
      }
    } catch (error) {
      const errorMessage = error instanceof Error 
        ? error.message 
        : typeof error === 'string' 
          ? error 
          : 'Ocurrió un error inesperado al cargar los juegos.';
      await this.modalService.notifyError(errorMessage);
    } finally {
      await this.modalService.closeModal();
    }
  }

  private async resolveSessionId(): Promise<string | null> {
    const session = await this.auth.getSession();
    const userId = session?.user?.id;
    if (!userId) return null;
    
    const result = await this.diningSessionService.getActiveSessionForUser(userId);
    return result.success ? result.data?.id ?? null : null;
  }

  protected getGameStatus(game: GameId): DiscountStatus | 'none' {
    const dbMap: Record<GameId, DbGameId> = {
      'mayor-menor': 'higher-lower',
      'piedra-papel-tijera': 'rock-paper-scissors',
      'simon-dice': 'simon-says'
    };

    const dbKey = dbMap[game];
    const attempt = this.playedGames().find(g => g.game === dbKey);
    
    if (attempt) {
      return attempt.status;
    }

    return this.role() === 'cliente' ? 'available' : 'none';
  }

  protected onGamePressed(game: GameId): void {
    this.router.navigateByUrl(`/cliente/juegos/${game}`);
  }
}