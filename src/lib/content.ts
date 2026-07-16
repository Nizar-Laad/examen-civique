import raw from '../generated/questions.json';
import type { Question, ThemeKey } from './types';
import { CONNAISSANCE_QUOTAS, EXAM, THEME_KEYS } from './examModel';

export const QUESTIONS = raw as unknown as Question[];

export const byId = new Map(QUESTIONS.map((q) => [q.id, q]));

export const connaissance = QUESTIONS.filter((q) => q.kind === 'connaissance');
export const situations = QUESTIONS.filter((q) => q.kind === 'situation');

export const byTheme: Record<ThemeKey, Question[]> = Object.fromEntries(
  THEME_KEYS.map((t) => [t, connaissance.filter((q) => q.themeKey === t)]),
) as Record<ThemeKey, Question[]>;

/** clé d'agrégation des stats : sous-thème pour les connaissances, principe pour les situations */
export function bucketOf(q: Question): string {
  return q.kind === 'situation' ? `principe:${q.principle}` : `${q.themeKey}:${q.subTheme}`;
}

/**
 * Poids "points d'examen" de chaque bucket, dérivé des quotas :
 * un sous-thème pèse sa part (dans la banque de son thème) du quota du thème ;
 * un principe pèse sa part des 12 points de mise en situation.
 * Σ poids = 40.
 */
export const BUCKET_WEIGHTS: Map<string, number> = (() => {
  const w = new Map<string, number>();
  for (const t of THEME_KEYS) {
    const qs = byTheme[t];
    if (qs.length === 0) continue;
    const perSub = new Map<string, number>();
    for (const q of qs) perSub.set(q.subTheme, (perSub.get(q.subTheme) ?? 0) + 1);
    for (const [sub, n] of perSub)
      w.set(`${t}:${sub}`, (CONNAISSANCE_QUOTAS[t] * n) / qs.length);
  }
  const perPrinciple = new Map<string, number>();
  for (const q of situations)
    perPrinciple.set(q.principle!, (perPrinciple.get(q.principle!) ?? 0) + 1);
  for (const [p, n] of perPrinciple)
    w.set(`principe:${p}`, (EXAM.situationCount * n) / Math.max(situations.length, 1));
  return w;
})();
