import type { Mention, Question, ThemeKey } from './lib/types';
import { BANKS, byId, situations, bucketOf, inMention } from './lib/content';
import { drawPractice } from './lib/draw';
import { getState } from './lib/store';
import { isDue } from './lib/scheduler';

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** cartes FSRS dues aujourd'hui, dans le périmètre de la mention active */
export function dueQuestions(mention: Mention): Question[] {
  const s = getState();
  return Object.entries(s.cards)
    .filter(([, c]) => isDue(c))
    .map(([qid]) => byId.get(qid)!)
    .filter((q) => q && inMention(q, mention));
}

/**
 * La « séance du jour » : cartes dues d'abord, complétées par le tirage
 * ciblé de la mention, diversifié en round-robin par bucket.
 */
export function buildDailyQueue(mention: Mention, goal: number): Question[] {
  const s = getState();
  const due = shuffle(dueQuestions(mention)).slice(0, goal);
  const dueIds = new Set(due.map((q) => q.id));

  const pool = drawPractice(s.attempts, goal * 3, mention).filter((q) => !dueIds.has(q.id));
  const byBucket = new Map<string, Question[]>();
  for (const q of pool) {
    const b = bucketOf(q);
    byBucket.set(b, [...(byBucket.get(b) ?? []), q]);
  }
  const buckets = [...byBucket.values()];
  const fill: Question[] = [];
  for (let round = 0; fill.length < goal - due.length && buckets.some((b) => b.length > round); round++)
    for (const b of buckets) {
      if (fill.length >= goal - due.length) break;
      if (b[round]) fill.push(b[round]);
    }
  return [...due, ...fill].slice(0, goal);
}

/** séance ciblée sur un bucket (sous-thème ou principe) de la mention active */
export function bucketQueue(mention: Mention, bucket: string, size = 10): Question[] {
  const pool = [...BANKS[mention].connaissance, ...situations].filter(
    (q) => bucketOf(q) === bucket,
  );
  return shuffle(pool).slice(0, size);
}

export function themeQueue(mention: Mention, theme: ThemeKey | 'situations', size = 10): Question[] {
  const s = getState();
  if (theme === 'situations') return shuffle(situations).slice(0, size);
  return drawPractice(s.attempts, size, mention, theme);
}
