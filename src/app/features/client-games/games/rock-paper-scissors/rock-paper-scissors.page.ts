import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IonContent } from '@ionic/angular/standalone';
import { UiFeedbackProcess } from 'src/app/services/ui-feedback-process/ui-feedback-process';
import { SecondaryButtonComponent } from "src/app/shared/ui/secondary-button/secondary-button.component";
import { OrderService, GameAttempt } from 'src/app/services/order/order-service';
import { SupaAuthService } from 'src/app/services/auth/supa-auth-service';
import { DiningSessionService } from 'src/app/services/dining-session/dining-session-service';
import { Router } from '@angular/router';

export type Weapon = 'rock' | 'paper' | 'scissors';

@Component({
  selector: 'app-rock-paper-scissors',
  templateUrl: './rock-paper-scissors.page.html',
  styleUrls: ['./rock-paper-scissors.page.scss'],
  standalone: true,
  imports: [IonContent, SecondaryButtonComponent, CommonModule]
})
export class RockPaperScissorsPage implements OnInit {
  private modalService = inject(UiFeedbackProcess);
  private auth = inject(SupaAuthService);
  private orderService = inject(OrderService);
  private diningSessionService = inject(DiningSessionService);
  private router = inject(Router);

  // Control del estado del juego y rondas
  protected isGameOver = false;
  protected currentRoundNum = 1;
  protected totalRounds = 5;
  protected playerScore = 0;
  protected botScore = 0;

  protected playerSelection: Weapon | null = null;
  protected botSelection: Weapon | null = null;
  protected gameResultText = '';

  // Control del Descuento
  private activeOrderId: string | null = null;
  private isClient = false;
  protected saveDiscountAttempts = true; 

  // Mapeo visual para mostrar los emojis e idioma en la UI de forma limpia
  protected weaponDetails: Record<Weapon, { label: string; emoji: string }> = {
    rock: { label: 'Piedra', emoji: '✊' },
    paper: { label: 'Papel', emoji: '✋' },
    scissors: { label: 'Tijera', emoji: '✌️' }
  };

  protected get roundLabel(): string {
    return `${this.currentRoundNum}/${this.totalRounds}`;
  }

  async ngOnInit() {
    await this.modalService.openModal();
    
    try {
      // 1. Verificar si es cliente
      const role = await this.auth.getUserRole();
      if (role === 'cliente') {
        this.isClient = true;
        
        // 2. Resolver sesión y orden activa
        const sessionId = await this.resolveSessionId();
        if (sessionId) {
          const orderResult = await this.orderService.getActiveOrderForSession(sessionId);
          if (orderResult.success && orderResult.order) {
            this.activeOrderId = orderResult.order.id;

            // 3. Revisar el historial de descuentos usando la clave 'rock-paper-scissors'
            let discountData = orderResult.order.discount;
            if (typeof discountData === 'string') {
              try { discountData = JSON.parse(discountData); } catch { discountData = null; }
            }

            if (Array.isArray(discountData)) {
              const alreadyPlayed = (discountData as GameAttempt[]).some(g => g.game === 'rock-paper-scissors');
              
              if (alreadyPlayed) {
                this.saveDiscountAttempts = false; 
              }
            }

            if (this.saveDiscountAttempts) {
              const lockAttempt = await this.orderService.updateOrderDiscount(
                this.activeOrderId,
                'rock-paper-scissors',
                'lose'
              );
              if (!lockAttempt.success) {
                console.error('Error al bloquear el intento preventivo:', lockAttempt.error);
              }
            }

          }
        }
      }
    } catch (error) {
      const errorMessage = error instanceof Error 
        ? error.message 
        : 'Ocurrió un error inesperado al procesar las credenciales.';
      await this.modalService.notifyError(errorMessage);
      this.router.navigateByUrl('/cliente/juegos');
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

  /**
   * Ejecuta la jugada al hacer click en una de las opciones
   */
  protected playGame(playerChoice: Weapon) {
    if (this.isGameOver) return;
    
    this.playerSelection = playerChoice;

    // Generar jugada del oponente (Bot) de manera aleatoria
    const weapons: Weapon[] = ['rock', 'paper', 'scissors'];
    const randomIndex = Math.floor(Math.random() * weapons.length);
    this.botSelection = weapons[randomIndex];

    this.evaluateRound();
  }

  private evaluateRound() {
    if (this.playerSelection === this.botSelection) {
      // Empate: En Piedra, Papel o Tijera se repite la ronda para desempatar sin avanzar de ronda
      this.gameResultText = '¡Empate en esta ronda! Vuelvan a tirar.';
      this.playerSelection = null;
      this.botSelection = null;
      return; 
    }

    // Reglas clásicas de victoria
    const playerWinsRound = 
      (this.playerSelection === 'rock' && this.botSelection === 'scissors') ||
      (this.playerSelection === 'paper' && this.botSelection === 'rock') ||
      (this.playerSelection === 'scissors' && this.botSelection === 'paper');

    if (playerWinsRound) {
      this.playerScore++;
      this.gameResultText = `¡Ganaste la ronda! (${this.playerScore} - ${this.botScore})`;
    } else {
      this.botScore++;
      this.gameResultText = `El Bot ganó la ronda. (${this.playerScore} - ${this.botScore})`;
    }

    // Comprobar si se ha alcanzado el límite de rondas
    if (this.currentRoundNum >= this.totalRounds) {
      const finalWin = this.playerScore > this.botScore;
      this.handleGameOver(finalWin);
    } else {
      // Avanzar a la siguiente ronda
      this.currentRoundNum++;
      this.playerSelection = null;
      this.botSelection = null;
    }
  }

  private async handleGameOver(didWin: boolean) {
    this.isGameOver = true;
    await this.modalService.openModal();

    try {

      if (this.isClient && this.activeOrderId && this.saveDiscountAttempts && didWin) {
        const saveResult = await this.orderService.updateOrderDiscount(
          this.activeOrderId, 
          'rock-paper-scissors', 
          'win'
        );

        if (!saveResult.success) {
          console.error('Error al actualizar el descuento a ganador:', saveResult.error);
        }
      }

      if (didWin) {
        const msg = this.saveDiscountAttempts 
          ? `¡Increíble! Ganaste el mejor de 5 (${this.playerScore}-${this.botScore}) y tu descuento fue acreditado.` 
          : `¡Ganaste el juego! (${this.playerScore}-${this.botScore}) [Modo práctica].`;
        await this.modalService.notifySucess(msg);
      } else {
        const msg = this.saveDiscountAttempts
          ? `¡Perdiste el juego! El marcador final fue (${this.playerScore}-${this.botScore}). Intento consumido.`
          : `¡Perdiste el juego! Marcador final (${this.playerScore}-${this.botScore}) [Modo práctica].`;
        await this.modalService.notifyError(msg);
      }

    } catch (error) {
      const errorMessage = error instanceof Error 
        ? error.message 
        : typeof error === 'string' 
          ? error 
          : 'Ocurrió un error inesperado guardando los datos.';
      await this.modalService.notifyError(errorMessage);
    } finally {
      this.router.navigateByUrl('/cliente/juegos');
    }
  }
}