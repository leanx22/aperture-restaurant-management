import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { IonContent, IonIcon, ViewWillEnter } from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { barChartOutline } from 'ionicons/icons';

import {
  BarController,
  BarElement,
  CategoryScale,
  Chart,
  ChartConfiguration,
  Legend,
  LinearScale,
  Tooltip,
} from 'chart.js';
import { BaseChartDirective } from 'ng2-charts';

import { BrandBackHeaderComponent } from 'src/app/shared/ui/brand-back-header/brand-back-header.component';
import { SurveyHighlight, SurveyService } from 'src/app/services/survey/survey-service';
import { UiFeedbackProcess } from 'src/app/services/ui-feedback-process/ui-feedback-process';

Chart.register(BarController, BarElement, CategoryScale, LinearScale, Tooltip, Legend);

const LABEL_BY_KEY: Record<SurveyHighlight, string> = {
  sabor: 'Sabor',
  atencion: 'Atención',
  ambiente: 'Ambiente',
  limpieza: 'Limpieza',
  tiempo_espera: 'Tiempo de espera',
};

@Component({
  selector: 'app-surveys-destacados',
  templateUrl: './destacados.page.html',
  styleUrls: ['../chart-shared.scss'],
  standalone: true,
  imports: [IonContent, IonIcon, BaseChartDirective, BrandBackHeaderComponent],
})
export class AdminSurveysDestacadosPage implements ViewWillEnter {
  private surveyService = inject(SurveyService);
  private feedback = inject(UiFeedbackProcess);
  private route = inject(ActivatedRoute);

  protected backRoute = (this.route.snapshot.data['backRoute'] as string) ?? '/admin/encuestas';
  protected isLoading = signal(true);
  protected hasData = signal(false);

  protected chartData = signal<ChartConfiguration<'bar'>['data']>({
    labels: [],
    datasets: [{ data: [], label: 'Menciones' }],
  });

  protected readonly chartOptions: ChartConfiguration<'bar'>['options'] = {
    responsive: true,
    maintainAspectRatio: false,
    indexAxis: 'y',
    scales: {
      x: { beginAtZero: true, ticks: { precision: 0 } },
    },
    plugins: {
      legend: { display: false },
      tooltip: { enabled: true },
    },
  };

  constructor() {
    addIcons({ barChartOutline });
  }

  async ionViewWillEnter(): Promise<void> {
    this.isLoading.set(true);
    await this.feedback.openModal();
    try {
      const summary = await this.surveyService.getFullSummary();
      const entries = this.surveyService.toHighlightsBreakdown(summary);
      const filtered = entries.filter(e => e.count > 0);
      this.hasData.set(filtered.length > 0);

      this.chartData.set({
        labels: filtered.map(e => LABEL_BY_KEY[e.key]),
        datasets: [
          {
            data: filtered.map(e => e.count),
            label: 'Menciones',
            backgroundColor: '#3b82f6',
            borderRadius: 6,
          },
        ],
      });
    } finally {
      await this.feedback.closeModal();
      this.isLoading.set(false);
    }
  }
}
