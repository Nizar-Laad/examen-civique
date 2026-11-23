import type { AttemptLog, Mention, Question } from './types';
import { bucketOf, byId, inMention } from './content';

export interface BucketStats {
  attempts: number;
  correct: number;
  accuracy: number; // lissée (Laplace) pour éviter 0/0 et les extrêmes précoces
}

const ROLLING_WINDOW = 20; // dernières tentatives par bucket

/** Précision glissante par bucket (sous-thème ou principe), lissage de Laplace. */
export function bucketStats(attempts: AttemptLog[]): Map<string, BucketStats> {
  const perBucket = new Map<string, boolean[]>();
  for (const a of attempts) {
    const q = byId.get(a.qid);
    if (!q) continue;
    const b = bucketOf(q);
    const arr = perBucket.get(b) ?? [];
    arr.push(a.correct);
    perBucket.set(b, arr);
  }
  const out = new Map<string, BucketStats>();
  for (const [b, arr] of perBucket) {
    const recent = arr.slice(-ROLLING_WINDOW);
    const correct = recent.filter(Boolean).length;
    out.set(b, {
      attempts: recent.length,
      correct,
      accuracy: (correct + 1) / (recent.length + 2),
    });
  }
  return out;
}

/** Précision non-lissée par thème (affichage tableau de bord), périmètre d'une mention. */
export function themeAccuracy(
  attempts: AttemptLog[],
  mention: Mention,
): Map<string, { n: number; acc: number }> {
  const per = new Map<string, { n: number; c: number }>();
  for (const a of attempts) {
    const q = byId.get(a.qid);
    if (!q || !inMention(q, mention)) continue;
    const key = q.kind === 'situation' ? 'situations' : q.themeKey;
    const e = per.get(key) ?? { n: 0, c: 0 };
    e.n++;
    if (a.correct) e.c++;
    per.set(key, e);
  }
  return new Map([...per].map(([k, { n, c }]) => [k, { n, acc: n ? c / n : 0 }]));
}

export interface MistakeEntry {
  question: Question;
  wrong: number;
  attempts: number;
  lastWasWrong: boolean;
}

/**
 * Journal d'erreurs : questions dont la dernière réponse est fausse, ou
 * ratées au moins deux fois. Triées par ce qui fait le plus mal
 * (taux d'erreur, puis nombre d'erreurs).
 */
export function mistakeJournal(attempts: AttemptLog[], mention?: Mention): MistakeEntry[] {
  const per = new Map<string, { wrong: number; total: number; lastWasWrong: boolean }>();
  for (const a of attempts) {
    const e = per.get(a.qid) ?? { wrong: 0, total: 0, lastWasWrong: false };
    e.total++;
    if (!a.correct) e.wrong++;
    e.lastWasWrong = !a.correct;
    per.set(a.qid, e);
  }
  const out: MistakeEntry[] = [];
  for (const [qid, e] of per) {
    if (!e.lastWasWrong && e.wrong < 2) continue;
    const question = byId.get(qid);
    if (!question) continue;
    if (mention && !inMention(question, mention)) continue;
    out.push({ question, wrong: e.wrong, attempts: e.total, lastWasWrong: e.lastWasWrong });
  }
  return out.sort(
    (a, b) => b.wrong / b.attempts - a.wrong / a.attempts || b.wrong - a.wrong,
  );
}

/** "Deviné juste" : correct mais déclaré pas sûr — à retravailler. */
export function luckyGuesses(attempts: AttemptLog[]): Question[] {
  const latest = new Map<string, AttemptLog>();
  for (const a of attempts) latest.set(a.qid, a);
  return [...latest.values()]
    .filter((a) => a.correct && a.confident === false)
    .map((a) => byId.get(a.qid)!)
    .filter(Boolean);
}
