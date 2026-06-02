import { HigherLowerDataService, HigherLowerItem } from './../../../../services/supabase/higher-lower-data/get-higher-lower-data';
import { Component, inject, OnInit } from '@angular/core';
import { IonContent } from '@ionic/angular/standalone';
import { UiFeedbackProcess } from 'src/app/services/ui-feedback-process/ui-feedback-process';
import { SecondaryButtonComponent } from "src/app/shared/ui/secondary-button/secondary-button.component";
import { CommonModule } from '@angular/common';
import { OrderService, GameAttempt } from 'src/app/services/order/order-service';
import { SupaAuthService } from 'src/app/services/auth/supa-auth-service';
import { DiningSessionService } from 'src/app/services/dining-session/dining-session-service';
import { Router } from '@angular/router';

@Component({
  selector: 'app-higher-lower',
  templateUrl: './higher-lower.page.html',
  styleUrls: ['./higher-lower.page.scss'],
  standalone: true,
  imports: [IonContent, SecondaryButtonComponent, CommonModule]
})
export class HigherLowerPage implements OnInit {
  private dataService = inject(HigherLowerDataService);
  private modalService = inject(UiFeedbackProcess);
  private auth = inject(SupaAuthService);
  private orderService = inject(OrderService);
  private diningSessionService = inject(DiningSessionService);
  private router = inject(Router);

  // Control del estado del juego
  private itemsList: HigherLowerItem[] = [];
  private currentIndex = 0;
  protected currentRoundNum = 1;
  protected totalRounds = 5;
  protected isGameOver = false;

  // Control del Descuento
  private activeOrderId: string | null = null;
  private isClient = false;
  protected saveDiscountAttempts = true;

  // Items expuestos a la vista
  protected currentItem!: HigherLowerItem;
  protected nextItem!: HigherLowerItem;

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

            // 3. Revisar el historial de descuentos
            let discountData = orderResult.order.discount;
            if (typeof discountData === 'string') {
              try { discountData = JSON.parse(discountData); } catch { discountData = null; }
            }

            if (Array.isArray(discountData)) {
              const alreadyPlayed = (discountData as GameAttempt[]).some(g => g.game === 'higher-lower');
              
              if (alreadyPlayed) {
                this.saveDiscountAttempts = false; 
              }
            }

            if (this.saveDiscountAttempts) {
              const lockAttempt = await this.orderService.updateOrderDiscount(
                this.activeOrderId,
                'higher-lower',
                'lose'
              );
              if (!lockAttempt.success) {
                console.error('Error al bloquear el intento preventivo:', lockAttempt.error);
              }
            }

          }
        }
      }

      // 4. Cargar tarjetas aleatorias para la partida actual
      const response = await this.dataService.getRandomItems(6);
      if (!response.success || !response.data || response.data.length < 2) {
        throw new Error('No se pudieron recuperar suficientes datos para jugar.');
      }

      this.itemsList = response.data;
      this.setupRounds();
      await this.modalService.closeModal();

    } catch (error) {
      const errorMessage = error instanceof Error 
        ? error.message 
        : typeof error === 'string' 
          ? error 
          : 'Ocurrió un error inesperado al cargar los datos.';
      
      await this.modalService.notifyError(errorMessage);
      this.router.navigateByUrl('/cliente/juegos');
    }
  }

  private async resolveSessionId(): Promise<string | null> {
    const session = await this.auth.getSession();
    const userId = session?.user?.id;
    if (!userId) return null;
    
    const result = await this.diningSessionService.getActiveSessionForUser(userId);
    return result.success ? result.data?.id ?? null : null;
  }

  private setupRounds() {
    this.currentItem = this.itemsList[this.currentIndex];
    this.nextItem = this.itemsList[this.currentIndex + 1];
  }

  protected onGuess(choice: 'higher' | 'lower') {
    if (this.isGameOver) return;

    const currentCount = this.currentItem.count;
    const nextCount = this.nextItem.count;

    const isHigherCorrect = nextCount >= currentCount && choice === 'higher';
    const isLowerCorrect = nextCount <= currentCount && choice === 'lower';

    if (isHigherCorrect || isLowerCorrect) {
      this.handleSuccess();
    } else {
      this.handleGameOver(false);
    }
  }

  private handleSuccess() {
    if (this.currentRoundNum === this.totalRounds) {
      this.handleGameOver(true);
      return;
    }

    this.currentIndex++;
    this.currentRoundNum++;
    this.setupRounds();
  }

  private async handleGameOver(didWin: boolean) {
    this.isGameOver = true;
    
    await this.modalService.openModal();

    try {
      if (this.isClient && this.activeOrderId && this.saveDiscountAttempts && didWin) {
        const saveResult = await this.orderService.updateOrderDiscount(
          this.activeOrderId, 
          'higher-lower', 
          'win'
        );

        if (!saveResult.success) {
          console.error('No se pudo actualizar el descuento ganador:', saveResult.error);
        }
      }

      if (didWin) {
        const msg = this.saveDiscountAttempts 
          ? '¡Felicitaciones! Completaste las 5 rondas con éxito y ganaste tu descuento.' 
          : '¡Felicitaciones! Ganaste la partida (Modo práctica, el intento previo ya fue usado).';
        
        await this.modalService.notifySucess(msg);
      } else {
        const msg = this.saveDiscountAttempts
          ? `¡Perdiste! El valor real de "${this.nextItem.title}" era ${this.nextItem.count}. Tu intento ha sido registrado.`
          : `¡Perdiste! El valor real de "${this.nextItem.title}" era ${this.nextItem.count}. (Modo práctica).`;
        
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