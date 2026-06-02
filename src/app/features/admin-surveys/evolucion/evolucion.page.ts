import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { IonContent, IonIcon, ViewWillEnter } from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { trendingUpOutline } from 'ionicons/icons';

import {
  CategoryScale,
  Chart,
  ChartConfiguration,
  Filler,
  Legend,
  LineController,
  LineElement,
  LinearScale,
  PointElement,
  Tooltip,
} from 'chart.js';
import { BaseChartDirective } from 'ng2-charts';

import { BrandBackHeaderComponent } from 'src/app/shared/ui/brand-back-header/brand-back-header.component';
import { SurveyService } from 'src/app/services/survey/survey-service';
import { UiFeedbackProcess } from 'src/app/services/ui-feedback-process/ui-feedback-process';

Chart.register(
  LineController,
  LineElement,
  PointElement,
  CategoryScale,
  LinearScale,
  Filler,
  Tooltip,
  Legend,
);

@Component({
  selector: 'app-surveys-evolucion',
  templateUrl: './evolucion.page.html',
  styleUrls: ['../chart-shared.scss'],
  standalone: true,
  imports: [IonContent, IonIcon, BaseChartDirective, BrandBackHeaderComponent],
})
export class AdminSurveysEvolucionPage implements ViewWillEnter {
  private surveyService = inject(SurveyService);
  private feedback = inject(UiFeedbackProcess);
  private route = inject(ActivatedRoute);

  protected backRoute = (this.route.snapshot.data['backRoute'] as string) ?? '/admin/encuestas';
  protected isLoading = signal(true);
  protected hasData = signal(false);

  protected chartData = signal<ChartConfiguration<'line'>['data']>({
    labels: [],
    datasets: [{ data: [], label: 'Calificación promedio' }],
  });

  protected readonly chartOptions: ChartConfiguration<'line'>['options'] = {
    responsive: true,
    maintainAspectRatio: false,
    scales: {
      y: { beginAtZero: false, min: 1, max: 5, ticks: { stepSize: 1 } },
    },
    plugins: {
      legend: { display: false },
      tooltip: { enabled: true },
    },
  };

  constructor() {
    addIcons({ trendingUpOutline });
  }

  async ionViewWillEnter(): Promise<void> {
    this.isLoading.set(true);
    await this.feedback.openModal();
    try {
      const summary = await this.surveyService.getFullSummary();
      const entries = summary.daily_avg;
      this.hasData.set(entries.length > 0);

      this.chartData.set({
        labels: entries.map(e => this.formatDay(e.day)),
        datasets: [
          {
            data: entries.map(e => e.avg),
            label: 'Calificación promedio',
            borderColor: '#2563eb',
            backgroundColor: 'rgba(37, 99, 235, 0.18)',
            fill: true,
            tension: 0.3,
            pointRadius: 3,
            pointBackgroundColor: '#2563eb',
          },
        ],
      });
    } finally {
      await this.feedback.closeModal();
      this.isLoading.set(false);
    }
  }

  private formatDay(iso: string): string {
    // iso = 'YYYY-MM-DD'. Mostramos dd/mm para densidad legible.
    const [, m, d] = iso.split('-');
    return `${d}/${m}`;
  }
}
