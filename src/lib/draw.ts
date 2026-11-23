import type { Mention, Question, ThemeKey } from './types';
import { CONNAISSANCE_QUOTAS_BY_MENTION, SITUATION_DRAW, THEME_KEYS } from './examModel';
import { BANKS, situations, bucketOf } from './content';
import { bucketStats } from './stats';
import type { AttemptLog } from './types';

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/**
 * Tirage d'un examen blanc pour une mention : 28 connaissances selon les
 * quotas par thème de SA banque + 12 situations (banque partagée) avec
 * diversité de principes. Ordre final mélangé.
 */
export function drawExam(mention: Mention): Question[] {
  const bank = BANKS[mention];
  const quotas = CONNAISSANCE_QUOTAS_BY_MENTION[mention];
  const picked: Question[] = [];
  const overflow: Question[] = [];

  for (const t of THEME_KEYS) {
    const pool = shuffle(bank.byTheme[t]);
    picked.push(...pool.slice(0, quotas[t]));
    overflow.push(...pool.slice(quotas[t]));
  }
  const targetConnaissance = Object.values(quotas).reduce((a, b) => a + b, 0);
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
  if (sits.length < SITUATION_DRAW.count) {
    for (const q of shuffle(situations)) {
      if (sits.length >= SITUATION_DRAW.count) break;
      if (!sits.includes(q)) sits.push(q);
    }
  }

  return shuffle([...picked, ...sits]);
}

/**
 * Sélection d'entraînement ciblée pour une mention :
 * (1 − précision_bucket) × poids_examen_bucket + bonus de nouveauté.
 * La précision par bucket est partagée entre mentions (le savoir se
 * transfère) ; les poids sont ceux de la mention active.
 */
export function drawPractice(
  attempts: AttemptLog[],
  count: number,
  mention: Mention,
  theme?: ThemeKey | 'situations',
): Question[] {
  const bank = BANKS[mention];
  const stats = bucketStats(attempts);
  const seen = new Set(attempts.map((a) => a.qid));

  let pool: Question[];
  if (theme === 'situations') pool = situations;
  else if (theme) pool = bank.byTheme[theme];
  else pool = [...THEME_KEYS.flatMap((t) => bank.byTheme[t]), ...situations];

  const scored = pool.map((q) => {
    const b = bucketOf(q);
    const acc = stats.get(b)?.accuracy ?? 0.5;
    const weight = bank.bucketWeights.get(b) ?? 0.5;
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
