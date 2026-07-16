import type { Question, ThemeKey } from './types';
import { CONNAISSANCE_QUOTAS, SITUATION_DRAW, THEME_KEYS } from './examModel';
import { byTheme, situations, bucketOf } from './content';
import { bucketStats } from './stats';
import type { AttemptLog } from './types';
import { BUCKET_WEIGHTS } from './content';

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/**
 * Tirage d'un examen blanc : 28 connaissances selon les quotas par thème
 * + 12 situations avec diversité de principes. Ordre final mélangé.
 * Si un panier est trop petit (banque incomplète), on complète depuis le reste.
 */
export function drawExam(): Question[] {
  const picked: Question[] = [];
  const overflow: Question[] = [];

  for (const t of THEME_KEYS) {
    const pool = shuffle(byTheme[t]);
    picked.push(...pool.slice(0, CONNAISSANCE_QUOTAS[t]));
    overflow.push(...pool.slice(CONNAISSANCE_QUOTAS[t]));
  }
  const targetConnaissance = Object.values(CONNAISSANCE_QUOTAS).reduce((a, b) => a + b, 0);
  while (picked.length < targetConnaissance && overflow.length > 0)
    picked.push(overflow.pop()!);

  const perPrinciple = new Map<string, number>();
  const sits: Question[] = [];
  for (const q of shuffle(situations)) {
    if (sits.length >= SITUATION_DRAW.count) break;
    const n = perPrinciple.get(q.principle!) ?? 0;
    if (n >= SITUATION_DRAW.maxPerPrinciple) continue;
    perPrinciple.set(q.principle!, n + 1);
    sits.push(q);
  }
  // banque trop petite pour respecter la diversité → compléter sans contrainte
  if (sits.length < SITUATION_DRAW.count) {
    for (const q of shuffle(situations)) {
      if (sits.length >= SITUATION_DRAW.count) break;
      if (!sits.includes(q)) sits.push(q);
    }
  }

  return shuffle([...picked, ...sits]);
}

/**
 * Sélection d'entraînement ciblée : score chaque question par
 * (1 − précision_bucket) × poids_examen_bucket, avec un bonus léger pour
 * les questions jamais vues. Les points se gagnent là où ça rapporte.
 */
export function drawPractice(
  attempts: AttemptLog[],
  count: number,
  theme?: ThemeKey | 'situations',
): Question[] {
  const stats = bucketStats(attempts);
  const seen = new Set(attempts.map((a) => a.qid));

  let pool: Question[];
  if (theme === 'situations') pool = situations;
  else if (theme) pool = byTheme[theme];
  else pool = [...THEME_KEYS.flatMap((t) => byTheme[t]), ...situations];

  const scored = pool.map((q) => {
    const b = bucketOf(q);
    const acc = stats.get(b)?.accuracy ?? 0.5;
    const weight = BUCKET_WEIGHTS.get(b) ?? 0.5;
    const noveltyBonus = seen.has(q.id) ? 0 : 0.3;
    return { q, score: (1 - acc) * weight + noveltyBonus + Math.random() * 0.4 };
  });
  return scored
    .sort((a, b) => b.score - a.score)
    .slice(0, count)
    .map((s) => s.q);
}

/** Mélange l'ordre d'affichage des options (anti-mémorisation de position). */
export function shuffledOptionOrder(q: Question): number[] {
  return shuffle(q.options.map((_, i) => i));
}
