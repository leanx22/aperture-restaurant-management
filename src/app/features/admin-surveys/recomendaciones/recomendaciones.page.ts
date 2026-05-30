import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { IonContent, IonIcon, ViewWillEnter } from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { pieChartOutline } from 'ionicons/icons';

import { ArcElement, Chart, ChartConfiguration, Legend, PieController, Tooltip } from 'chart.js';
import { BaseChartDirective } from 'ng2-charts';

import { BrandBackHeaderComponent } from 'src/app/shared/ui/brand-back-header/brand-back-header.component';
import { SurveyRecommends, SurveyService } from 'src/app/services/survey/survey-service';
import { UiFeedbackProcess } from 'src/app/services/ui-feedback-process/ui-feedback-process';

// Registro local: solo lo necesario para una torta. Evita arrastrar los demás
// controllers cuando esta page se carga por lazy route.
Chart.register(PieController, ArcElement, Tooltip, Legend);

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
  selector: 'app-surveys-recomendaciones',
  templateUrl: './recomendaciones.page.html',
  styleUrls: ['../chart-shared.scss'],
  standalone: true,
  imports: [IonContent, IonIcon, BaseChartDirective, BrandBackHeaderComponent],
})
export class AdminSurveysRecomendacionesPage implements ViewWillEnter {
  private surveyService = inject(SurveyService);
  private feedback = inject(UiFeedbackProcess);
  private route = inject(ActivatedRoute);

  protected backRoute = (this.route.snapshot.data['backRoute'] as string) ?? '/admin/encuestas';
  protected isLoading = signal(true);
  protected hasData = signal(false);
  protected total = signal(0);

  protected chartData = signal<ChartConfiguration<'pie'>['data']>({
    labels: [],
    datasets: [{ data: [], backgroundColor: [] }],
  });

  protected readonly chartOptions: ChartConfiguration<'pie'>['options'] = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { position: 'bottom', labels: { font: { size: 14 } } },
      tooltip: { enabled: true },
    },
  };

  constructor() {
    addIcons({ pieChartOutline });
  }

  async ionViewWillEnter(): Promise<void> {
    this.isLoading.set(true);
    await this.feedback.openModal();
    try {
      const summary = await this.surveyService.getFullSummary();
      const ordered: SurveyRecommends[] = ['si', 'quizas', 'no'];
      const filtered = ordered
        .map(key => ({ key, count: summary.recommends[key] ?? 0 }))
        .filter(e => e.count > 0);

      const total = filtered.reduce((acc, e) => acc + e.count, 0);
      this.total.set(total);
      this.hasData.set(filtered.length > 0);

      this.chartData.set({
        labels: filtered.map(e => LABEL_BY_KEY[e.key]),
        datasets: [
          {
            data: filtered.map(e => e.count),
            backgroundColor: filtered.map(e => COLOR_BY_KEY[e.key]),
            borderWidth: 0,
          },
        ],
      });
    } finally {
      await this.feedback.closeModal();
      this.isLoading.set(false);
    }
  }
}
