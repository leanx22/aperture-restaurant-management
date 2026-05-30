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

export interface PublicSummary {
  count: number;
  avg_rating: number | null;
  recommends: Partial<Record<SurveyRecommends, number>>;
}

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

  async getRecommendationsBreakdown(): Promise<BreakdownEntry<SurveyRecommends>[]> {
    const { data, error } = await this.supabase
      .from('surveys')
      .select('answers');

    if (error || !data) return [];

    const counts: Record<string, number> = {};
    for (const row of data as { answers: SurveyAnswers }[]) {
      const r = row.answers?.recommends;
      if (!r) continue;
      counts[r] = (counts[r] ?? 0) + 1;
    }
    return Object.entries(counts).map(([key, count]) => ({
      key: key as SurveyRecommends,
      count,
    }));
  }

  async getHighlightsBreakdown(): Promise<BreakdownEntry<SurveyHighlight>[]> {
    const { data, error } = await this.supabase
      .from('surveys')
      .select('answers');

    if (error || !data) return [];

    const counts: Record<string, number> = {};
    for (const row of data as { answers: SurveyAnswers }[]) {
      const highlights = row.answers?.highlights ?? [];
      for (const h of highlights) {
        counts[h] = (counts[h] ?? 0) + 1;
      }
    }
    return Object.entries(counts)
      .map(([key, count]) => ({ key: key as SurveyHighlight, count }))
      .sort((a, b) => b.count - a.count);
  }

  async getDailyAvgRating(days = 30): Promise<DailyAvg[]> {
    const since = new Date();
    since.setDate(since.getDate() - days);

    const { data, error } = await this.supabase
      .from('surveys')
      .select('submitted_at, answers')
      .gte('submitted_at', since.toISOString())
      .order('submitted_at', { ascending: true });

    if (error || !data) return [];

    const buckets = new Map<string, { sum: number; n: number }>();
    for (const row of data as { submitted_at: string; answers: SurveyAnswers }[]) {
      const day = row.submitted_at.slice(0, 10);
      const rating = Number(row.answers?.overall_rating);
      if (!Number.isFinite(rating)) continue;
      const bucket = buckets.get(day) ?? { sum: 0, n: 0 };
      bucket.sum += rating;
      bucket.n += 1;
      buckets.set(day, bucket);
    }

    return Array.from(buckets.entries()).map(([day, { sum, n }]) => ({
      day,
      avg: Math.round((sum / n) * 10) / 10,
    }));
  }

  async getPublicSummary(): Promise<PublicSummary> {
    const { data, error } = await this.supabase.rpc('surveys_public_summary');
    if (error || !data) return { count: 0, avg_rating: null, recommends: {} };
    return data as PublicSummary;
  }
}
