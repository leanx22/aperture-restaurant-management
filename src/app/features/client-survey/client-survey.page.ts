import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import {
  IonContent,
  IonCheckbox,
  IonRadio,
  IonRadioGroup,
  IonRange,
  IonSelect,
  IonSelectOption,
  ViewWillEnter,
} from '@ionic/angular/standalone';

import { BrandBackHeaderComponent } from 'src/app/shared/ui/brand-back-header/brand-back-header.component';
import { PrimaryButtonComponent } from 'src/app/shared/ui/primary-button/primary-button.component';
import { StarRatingComponent } from 'src/app/shared/ui/star-rating/star-rating.component';
import { TextareaFieldComponent } from 'src/app/shared/ui/textarea-field/textarea-field.component';
import { SupaAuthService } from 'src/app/services/auth/supa-auth-service';
import { DiningSessionService } from 'src/app/services/dining-session/dining-session-service';
import { UiFeedbackProcess } from 'src/app/services/ui-feedback-process/ui-feedback-process';
import {
  SurveyAnswers,
  SurveyFoodQuality,
  SurveyHighlight,
  SurveyRecommends,
  SurveyService,
} from 'src/app/services/survey/survey-service';

interface OptionItem<T extends string> {
  value: T;
  label: string;
}

@Component({
  selector: 'app-client-survey',
  templateUrl: './client-survey.page.html',
  styleUrls: ['./client-survey.page.scss'],
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    IonContent,
    IonCheckbox,
    IonRadio,
    IonRadioGroup,
    IonRange,
    IonSelect,
    IonSelectOption,
    BrandBackHeaderComponent,
    PrimaryButtonComponent,
    StarRatingComponent,
    TextareaFieldComponent,
  ],
})
export class ClientSurveyPage implements ViewWillEnter {
  private auth = inject(SupaAuthService);
  private diningSessionService = inject(DiningSessionService);
  private surveyService = inject(SurveyService);
  private feedback = inject(UiFeedbackProcess);
  private router = inject(Router);

  protected readonly foodQualityOptions: OptionItem<SurveyFoodQuality>[] = [
    { value: 'excelente', label: 'Excelente' },
    { value: 'muy_bueno', label: 'Muy bueno' },
    { value: 'bueno', label: 'Bueno' },
    { value: 'regular', label: 'Regular' },
    { value: 'malo', label: 'Malo' },
  ];

  protected readonly highlightOptions: OptionItem<SurveyHighlight>[] = [
    { value: 'sabor', label: 'Sabor' },
    { value: 'atencion', label: 'Atención' },
    { value: 'ambiente', label: 'Ambiente' },
    { value: 'limpieza', label: 'Limpieza' },
    { value: 'tiempo_espera', label: 'Tiempo de espera' },
  ];

  protected readonly recommendsOptions: OptionItem<SurveyRecommends>[] = [
    { value: 'si', label: 'Sí' },
    { value: 'quizas', label: 'Quizás' },
    { value: 'no', label: 'No' },
  ];

  protected overallRating = signal(0);
  protected foodQuality = signal<SurveyFoodQuality | null>(null);
  protected highlights = signal<SurveyHighlight[]>([]);
  protected satisfactionScore = signal(50);
  protected recommends = signal<SurveyRecommends | null>(null);
  protected comments = signal('');

  protected isLoading = signal(true);
  protected isSubmitting = signal(false);
  // submitAttempted activa los errores inline en las cards al primer intento de
  // envío. No se resetea automáticamente: a medida que el usuario completa, el
  // computed isQuestionAnswered hace que el error desaparezca card por card.
  protected submitAttempted = signal(false);
  private diningSessionId: string | null = null;
  private submittedBy: string | null = null;

  protected isQuestionAnswered(qId: number): boolean {
    switch (qId) {
      case 1: return this.overallRating() >= 1;
      case 2: return !!this.foodQuality();
      case 3: return this.highlights().length > 0;
      case 4: return true;  // slider arranca en 50, siempre válido
      case 5: return !!this.recommends();
      case 6: return true;  // comentarios opcional
      default: return true;
    }
  }

  protected shouldShowError(qId: number): boolean {
    return this.submitAttempted() && !this.isQuestionAnswered(qId);
  }

  async ionViewWillEnter(): Promise<void> {
    this.resetState();
    this.isLoading.set(true);
    await this.feedback.openModal();
    try {
      const session = await this.auth.getSession();
      const userId = session?.user?.id ?? null;
      if (!userId) {
        await this.feedback.notifyError('No pudimos identificarte. Iniciá sesión.');
        await this.router.navigateByUrl('/login');
        return;
      }
      this.submittedBy = userId;

      const sessionResult = await this.diningSessionService.getActiveSessionForUser(userId);
      const sessionId = sessionResult.success ? sessionResult.data?.id ?? null : null;
      if (!sessionId) {
        await this.feedback.notifyError('No encontramos una visita activa para esta encuesta.');
        await this.router.navigateByUrl('/cliente/hub');
        return;
      }
      this.diningSessionId = sessionId;

      const existing = await this.surveyService.getMySurveyForSession(sessionId);
      if (existing) {
        await this.feedback.closeModal();
        await this.feedback.toastMessage(
          'Ya respondiste la encuesta de esta visita.',
          'warning',
          4000,
        );
        await this.router.navigateByUrl('/cliente/hub');
        return;
      }
    } finally {
      await this.feedback.closeModal();
      this.isLoading.set(false);
    }
  }

  protected onOverallRatingChange(value: number): void {
    this.overallRating.set(value);
  }

  protected onFoodQualityChange(value: SurveyFoodQuality): void {
    this.foodQuality.set(value);
  }

  protected onHighlightToggle(value: SurveyHighlight, checked: boolean): void {
    const current = this.highlights();
    if (checked) {
      if (!current.includes(value)) this.highlights.set([...current, value]);
    } else {
      this.highlights.set(current.filter(h => h !== value));
    }
  }

  protected isHighlightChecked(value: SurveyHighlight): boolean {
    return this.highlights().includes(value);
  }

  protected onSatisfactionChange(event: CustomEvent): void {
    const detail = event.detail as { value?: number };
    if (typeof detail?.value === 'number') {
      this.satisfactionScore.set(detail.value);
    }
  }

  protected onRecommendsChange(event: CustomEvent): void {
    const detail = event.detail as { value?: SurveyRecommends };
    if (detail?.value) this.recommends.set(detail.value);
  }

  protected onCommentsChange(value: string): void {
    // Cap defensivo a 280 caracteres por si el usuario pega texto largo.
    this.comments.set(value.slice(0, 280));
  }

  protected async onSubmit(): Promise<void> {
    if (this.isSubmitting()) return;

    const allRequiredAnswered = [1, 2, 3, 5].every(q => this.isQuestionAnswered(q));
    if (!allRequiredAnswered) {
      this.submitAttempted.set(true);
      await this.feedback.triggerErrorHaptic('medium');
      return;
    }

    if (!this.diningSessionId || !this.submittedBy) {
      await this.feedback.notifyError('No pudimos identificar la visita actual.');
      return;
    }

    const food = this.foodQuality();
    const reco = this.recommends();
    if (!food || !reco) return;

    const answers: SurveyAnswers = {
      overall_rating: this.overallRating(),
      food_quality: food,
      highlights: this.highlights(),
      satisfaction_score: this.satisfactionScore(),
      recommends: reco,
    };
    const trimmedComments = this.comments().trim();
    if (trimmedComments) answers.comments = trimmedComments;

    this.isSubmitting.set(true);
    await this.feedback.openModal();
    const result = await this.surveyService.submitSurvey(
      this.diningSessionId,
      this.submittedBy,
      answers,
    );
    this.isSubmitting.set(false);

    if (!result.success) {
      await this.feedback.notifyError(result.message ?? 'No pudimos guardar la encuesta.');
      return;
    }

    await this.feedback.notifySucess('¡Gracias! Recibimos tu encuesta.');
    await this.router.navigateByUrl('/cliente/hub');
  }

  private resetState(): void {
    this.overallRating.set(0);
    this.foodQuality.set(null);
    this.highlights.set([]);
    this.satisfactionScore.set(50);
    this.recommends.set(null);
    this.comments.set('');
    this.submitAttempted.set(false);
    this.diningSessionId = null;
    this.submittedBy = null;
  }
}
