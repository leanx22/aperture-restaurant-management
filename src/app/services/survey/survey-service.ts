import { inject, Injectable } from '@angular/core';
import { SUPABASE_CLIENT } from 'src/app/tokens/supabase/supabase.token';

export type SurveyRecommends = 'si' | 'quizas' | 'no';

export type SurveyFoodQuality =
  | 'excelente'
  | 'muy_bueno'
  | 'bueno'
  | 'regular'
  | 'malo';

export type SurveyHighlight =
  | 'sabor'
  | 'atencion'
  | 'ambiente'
  | 'limpieza'
  | 'tiempo_espera';

export interface SurveyAnswers {
  overall_rating: number;
  food_quality: SurveyFoodQuality;
  highlights: SurveyHighlight[];
  satisfaction_score: number;
  recommends: SurveyRecommends;
  comments?: string;
}

export interface SurveyRow {
  id: string;
  dining_session_id: string;
  submitted_by: string;
  submitted_at: string;
  answers: SurveyAnswers;
}

export interface SubmitResult {
  success: boolean;
  message?: string;
}

export interface BreakdownEntry<K extends string = string> {
  key: K;
  count: number;
}

export interface DailyAvg {
  day: string;
  avg: number;
}

export interface FullSummary {
  count: number;
  avg_rating: number | null;
  recommends: Partial<Record<SurveyRecommends, number>>;
  highlights: Partial<Record<SurveyHighlight, number>>;
  daily_avg: DailyAvg[];
}

const EMPTY_SUMMARY: FullSummary = {
  count: 0,
  avg_rating: null,
  recommends: {},
  highlights: {},
  daily_avg: [],
};

@Injectable({ providedIn: 'root' })
export class SurveyService {
  private supabase = inject(SUPABASE_CLIENT);

  async submitSurvey(
    diningSessionId: string,
    submittedBy: string,
    answers: SurveyAnswers,
  ): Promise<SubmitResult> {
    const { error } = await this.supabase.from('surveys').insert({
      dining_session_id: diningSessionId,
      submitted_by: submittedBy,
      answers,
    });

    if (error) {
      // unique_violation = una respuesta por estadía
      if (error.code === '23505') {
        return { success: false, message: 'Ya respondiste la encuesta de esta visita.' };
      }
      return { success: false, message: 'No pudimos guardar la encuesta. Intentalo de nuevo.' };
    }

    return { success: true };
  }

  async getMySurveyForSession(diningSessionId: string): Promise<SurveyRow | null> {
    const { data, error } = await this.supabase
      .from('surveys')
      .select('*')
      .eq('dining_session_id', diningSessionId)
      .maybeSingle();

    if (error || !data) return null;
    return data as SurveyRow;
  }

  // Single source of truth para todos los gráficos. El RPC público devuelve
  // los 3 datasets agregados en un solo round-trip; admin y /encuestas-previas
  // comparten el mismo camino así no hay divergencia.
  async getFullSummary(): Promise<FullSummary> {
    const { data, error } = await this.supabase.rpc('surveys_public_summary');
    if (error || !data) return { ...EMPTY_SUMMARY };
    const raw = data as Partial<FullSummary>;
    return {
      count: raw.count ?? 0,
      avg_rating: raw.avg_rating ?? null,
      recommends: raw.recommends ?? {},
      highlights: raw.highlights ?? {},
      daily_avg: raw.daily_avg ?? [],
    };
  }

  toRecommendsBreakdown(summary: FullSummary): BreakdownEntry<SurveyRecommends>[] {
    return (Object.entries(summary.recommends) as [SurveyRecommends, number][])
      .map(([key, count]) => ({ key, count }));
  }

  toHighlightsBreakdown(summary: FullSummary): BreakdownEntry<SurveyHighlight>[] {
    return (Object.entries(summary.highlights) as [SurveyHighlight, number][])
      .map(([key, count]) => ({ key, count }))
      .sort((a, b) => b.count - a.count);
  }
}
