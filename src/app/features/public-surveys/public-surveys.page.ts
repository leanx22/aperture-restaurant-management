import { Component, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IonContent, IonIcon, ViewWillEnter } from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { starOutline, star } from 'ionicons/icons';

import { BrandBackHeaderComponent } from 'src/app/shared/ui/brand-back-header/brand-back-header.component';
import { PrimaryButtonComponent } from 'src/app/shared/ui/primary-button/primary-button.component';
import { SurveyRecommends, SurveyService } from 'src/app/services/survey/survey-service';
import { Router } from '@angular/router';

interface RecommendsRow {
  key: SurveyRecommends;
  label: string;
  count: number;
  pct: number;
  color: string;
}

const LABEL_BY_KEY: Record<SurveyRecommends, string> = {
  si: 'Sí',
  quizas: 'Quizás',
  no: 'No',
};

const COLOR_BY_KEY: Record<SurveyRecommends, string> = {
  si: '#22c55e',
  quizas: '#f59e0b',
  no: '#ef4444',
};

@Component({
  selector: 'app-public-surveys',
  templateUrl: './public-surveys.page.html',
  styleUrls: ['./public-surveys.page.scss'],
  standalone: true,
  imports: [
    CommonModule,
    IonContent,
    IonIcon,
    BrandBackHeaderComponent,
    PrimaryButtonComponent,
  ],
})
export class PublicSurveysPage implements ViewWillEnter {
  private surveyService = inject(SurveyService);
  private router = inject(Router);

  protected isLoading = signal(true);
  protected total = signal(0);
  protected avgRating = signal<number | null>(null);
  protected rows = signal<RecommendsRow[]>([]);

  protected hasData = computed(() => this.total() > 0);
  protected readonly starPositions = [1, 2, 3, 4, 5];

  constructor() {
    addIcons({ star, starOutline });
  }

  async ionViewWillEnter(): Promise<void> {
    this.isLoading.set(true);
    try {
      const summary = await this.surveyService.getPublicSummary();
      this.total.set(summary.count);
      this.avgRating.set(summary.avg_rating);

      const ordered: SurveyRecommends[] = ['si', 'quizas', 'no'];
      const totalRec = ordered.reduce((acc, k) => acc + (summary.recommends[k] ?? 0), 0);
      this.rows.set(
        ordered.map(key => {
          const count = summary.recommends[key] ?? 0;
          return {
            key,
            label: LABEL_BY_KEY[key],
            count,
            pct: totalRec === 0 ? 0 : Math.round((count / totalRec) * 100),
            color: COLOR_BY_KEY[key],
          };
        }),
      );
    } finally {
      this.isLoading.set(false);
    }
  }

  protected onBackPressed(): void {
    this.router.navigateByUrl('/login');
  }

  protected isStarFilled(position: number): boolean {
    const avg = this.avgRating();
    if (avg === null) return false;
    return position <= Math.round(avg);
  }
}
