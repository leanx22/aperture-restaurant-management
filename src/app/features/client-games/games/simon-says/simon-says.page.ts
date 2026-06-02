import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IonContent } from '@ionic/angular/standalone';
import { UiFeedbackProcess } from 'src/app/services/ui-feedback-process/ui-feedback-process';
import { SecondaryButtonComponent } from "src/app/shared/ui/secondary-button/secondary-button.component";
import { OrderService, GameAttempt } from 'src/app/services/order/order-service';
import { SupaAuthService } from 'src/app/services/auth/supa-auth-service';
import { DiningSessionService } from 'src/app/services/dining-session/dining-session-service';
import { Router } from '@angular/router';

interface GridCell {
  id: number;
  colorClass: string;
}

@Component({
  selector: 'app-simon-says',
  templateUrl: './simon-says.page.html',
  styleUrls: ['./simon-says.page.scss'],
  standalone: true,
  imports: [IonContent, SecondaryButtonComponent, CommonModule]
})
export class SimonSaysPage implements OnInit {
  private modalService = inject(UiFeedbackProcess);
  private auth = inject(SupaAuthService);
  private orderService = inject(OrderService);
  private diningSessionService = inject(DiningSessionService);
  private router = inject(Router);

  // Propiedades de las rondas estipuladas
  protected readonly stepsPerRound = [3, 5, 10];
  protected currentRoundNum = 1;
  protected totalRounds = 3;
  
  // Estado del flujo del juego
  protected gameStarted = false;
  protected isGameOver = false;
  protected isPlayingSequence = false;
  protected gameResultText = '';
  protected activeCellId: number | null = null;

  // Secuencias
  private generatedSequence: number[] = [];
  protected playerSequence: number[] = [];

  // Infraestructura de Descuentos
  private activeOrderId: string | null = null;
  private isClient = false;
  protected saveDiscountAttempts = true;

  // Definición de grilla 5x5 con colores bien diferenciados
  protected gridCells: GridCell[] = [
    { id: 1, colorClass: 'bg-red-500' },     { id: 2, colorClass: 'bg-orange-500' },  { id: 3, colorClass: 'bg-amber-500' },   { id: 4, colorClass: 'bg-yellow-500' },  { id: 5, colorClass: 'bg-lime-500' },
    { id: 6, colorClass: 'bg-green-500' },   { id: 7, colorClass: 'bg-emerald-500' }, { id: 8, colorClass: 'bg-teal-500' },    { id: 9, colorClass: 'bg-cyan-500' },    { id: 10, colorClass: 'bg-sky-500' },
    { id: 11, colorClass: 'bg-blue-500' },    { id: 12, colorClass: 'bg-indigo-500' }, { id: 13, colorClass: 'bg-violet-500' }, { id: 14, colorClass: 'bg-purple-500' }, { id: 15, colorClass: 'bg-fuchsia-500' },
    { id: 16, colorClass: 'bg-pink-500' },    { id: 17, colorClass: 'bg-rose-500' },   { id: 18, colorClass: 'bg-red-700' },    { id: 19, colorClass: 'bg-orange-700' }, { id: 20, colorClass: 'bg-amber-700' },
    { id: 21, colorClass: 'bg-emerald-700' }, { id: 22, colorClass: 'bg-teal-700' },   { id: 23, colorClass: 'bg-blue-700' },   { id: 24, colorClass: 'bg-violet-700' }, { id: 25, colorClass: 'bg-pink-700' }
  ];

  protected get roundLabel(): string {
    return `${this.currentRoundNum}/${this.totalRounds}`;
  }

  async ngOnInit() {
    await this.modalService.openModal();
    try {
      const role = await this.auth.getUserRole();
      if (role === 'cliente') {
        this.isClient = true;
        const sessionId = await this.resolveSessionId();
        if (sessionId) {
          const orderResult = await this.orderService.getActiveOrderForSession(sessionId);
          if (orderResult.success && orderResult.order) {
            this.activeOrderId = orderResult.order.id;

            let discountData = orderResult.order.discount;
            if (typeof discountData === 'string') {
              try { discountData = JSON.parse(discountData); } catch { discountData = null; }
            }

            if (Array.isArray(discountData)) {
              const alreadyPlayed = (discountData as GameAttempt[]).some(g => g.game === 'simon-says');
              if (alreadyPlayed) {
                this.saveDiscountAttempts = false; 
              }
            }
          }
        }
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Error inesperado al cargar el juego.';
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
   * Inicia el juego desde la primera ronda y bloquea el descuento de forma preventiva
   */
  protected async startGame() {
    this.gameStarted = true;
    this.isGameOver = false;
    this.currentRoundNum = 1;
    this.gameResultText = '';

    if (this.isClient && this.activeOrderId && this.saveDiscountAttempts) {
      const lockAttempt = await this.orderService.updateOrderDiscount(
        this.activeOrderId,
        'simon-says',
        'lose'
      );
      if (!lockAttempt.success) {
        console.error('Error al registrar el intento preventivo de Simón Dice:', lockAttempt.error);
      }
    }

    this.generateRoundSequence();
  }

  /**
   * Genera el set de pasos completo requerido para la ronda activa
   */
  private generateRoundSequence() {
    this.playerSequence = [];
    this.generatedSequence = [];
    const neededSteps = this.stepsPerRound[this.currentRoundNum - 1];

    for (let i = 0; i < neededSteps; i++) {
      const randomCellId = Math.floor(Math.random() * 25) + 1;
      this.generatedSequence.push(randomCellId);
    }

    this.playSequence();
  }

  /**
   * Ejecuta la animación visual del patrón con intervalos de 1.5 segundos por elemento
   */
  private async playSequence() {
    this.isPlayingSequence = true;
    this.gameResultText = `Reproduciendo patrón de ${this.generatedSequence.length} pasos...`;

    for (const cellId of this.generatedSequence) {
      await this.delay(200);
      this.activeCellId = cellId;
      await this.delay(1500);
      this.activeCellId = null;
    }

    this.isPlayingSequence = false;
    this.gameResultText = '¡Tu turno!';
  }

  /**
   * Maneja el evento click del cliente sobre un cuadrante de color
   */
  protected onCellClick(cellId: number) {
    if (this.isPlayingSequence || !this.gameStarted || this.isGameOver) return;

    this.activeCellId = cellId;
    setTimeout(() => this.activeCellId = null, 250);

    this.playerSequence.push(cellId);
    const currentStepIndex = this.playerSequence.length - 1;

    if (this.playerSequence[currentStepIndex] !== this.generatedSequence[currentStepIndex]) {
      this.handleGameOver(false);
      return;
    }

    if (this.playerSequence.length === this.generatedSequence.length) {
      this.evaluateNextProgression();
    }
  }

  /**
   * Evalúa si avanza de ronda o dictamina la victoria absoluta
   */
  private evaluateNextProgression() {
    if (this.currentRoundNum >= this.totalRounds) {
      this.handleGameOver(true);
    } else {
      this.currentRoundNum++;
      this.gameResultText = `¡Ronda completada! Prepárate para la ronda ${this.currentRoundNum}.`;
      setTimeout(() => {
        this.generateRoundSequence();
      }, 2000);
    }
  }

  /**
   * Concluye la partida, persiste en Supabase si aplica y emite notificaciones UI
   */
  private async handleGameOver(didWin: boolean) {
    this.isGameOver = true;
    await this.modalService.openModal();

    try {
      if (this.isClient && this.activeOrderId && this.saveDiscountAttempts && didWin) {
        const saveResult = await this.orderService.updateOrderDiscount(
          this.activeOrderId, 
          'simon-says', 
          'win'
        );

        if (!saveResult.success) {
          console.error('Error al actualizar el descuento a ganador:', saveResult.error);
        }
      }

      if (didWin) {
        const msg = this.saveDiscountAttempts
          ? '¡Perfecto! Completaste las 3 rondas sin fallar. Tu descuento fue guardado.'
          : '¡Ganaste! Completaste todos los patrones de Simón Dice (Modo recreativo).';
        await this.modalService.notifySucess(msg);
      } else {
        const msg = this.saveDiscountAttempts
          ? `Te equivocaste en la ronda ${this.currentRoundNum}. Intento consumido.`
          : `Fallaste el patrón en la ronda ${this.currentRoundNum} (Modo recreativo).`;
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
      await this.modalService.closeModal();
      this.router.navigateByUrl('/cliente/juegos');
    }
  }

  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}