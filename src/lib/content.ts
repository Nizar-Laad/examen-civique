import raw from '../generated/questions.json';
import type { Mention, Question, ThemeKey } from './types';
import { CONNAISSANCE_QUOTAS_BY_MENTION, EXAM, MENTIONS, THEME_KEYS } from './examModel';

export const QUESTIONS = raw as unknown as Question[];

export const byId = new Map(QUESTIONS.map((q) => [q.id, q]));

/** mises en situation : partagées entre toutes les mentions */
export const situations = QUESTIONS.filter((q) => q.kind === 'situation');

/** clé d'agrégation des stats : sous-thème pour les connaissances, principe pour les situations.
 *  Volontairement sans mention : la maîtrise d'un sous-thème se transfère entre banques. */
export function bucketOf(q: Question): string {
  return q.kind === 'situation' ? `principe:${q.principle}` : `${q.themeKey}:${q.subTheme}`;
}

export interface Bank {
  mention: Mention;
  connaissance: Question[];
  byTheme: Record<ThemeKey, Question[]>;
  /** poids « points d'examen » par bucket, Σ = 40 (28 connaissance + 12 situation) */
  bucketWeights: Map<string, number>;
}

function buildBank(mention: Mention): Bank {
  const connaissance = QUESTIONS.filter((q) => q.kind === 'connaissance' && q.mention === mention);
  const byTheme = Object.fromEntries(
    THEME_KEYS.map((t) => [t, connaissance.filter((q) => q.themeKey === t)]),
  ) as Record<ThemeKey, Question[]>;

  const w = new Map<string, number>();
  const quotas = CONNAISSANCE_QUOTAS_BY_MENTION[mention];
  for (const t of THEME_KEYS) {
    const qs = byTheme[t];
    if (qs.length === 0) continue;
    const perSub = new Map<string, number>();
    for (const q of qs) perSub.set(q.subTheme, (perSub.get(q.subTheme) ?? 0) + 1);
    for (const [sub, n] of perSub) w.set(`${t}:${sub}`, (quotas[t] * n) / qs.length);
  }
  const perPrinciple = new Map<string, number>();
  for (const q of situations)
    perPrinciple.set(q.principle!, (perPrinciple.get(q.principle!) ?? 0) + 1);
  for (const [p, n] of perPrinciple)
    w.set(`principe:${p}`, (EXAM.situationCount * n) / Math.max(situations.length, 1));

  return { mention, connaissance, byTheme, bucketWeights: w };
}

export const BANKS: Record<Mention, Bank> = Object.fromEntries(
  MENTIONS.map((m) => [m, buildBank(m)]),
) as Record<Mention, Bank>;

/** une question appartient-elle au périmètre d'une mention ? (situations : toujours) */
export function inMention(q: Question, mention: Mention): boolean {
  return q.kind === 'situation' || q.mention === mention;
}
