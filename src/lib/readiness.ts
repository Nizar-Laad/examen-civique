import type { AttemptLog, MockResult } from './types';
import { BUCKET_WEIGHTS } from './content';
import { EXAM, TARGET_MS_PER_QUESTION } from './examModel';
import { bucketStats } from './stats';

export type ReadinessLevel = 'red' | 'amber' | 'green';

export interface Readiness {
  level: ReadinessLevel;
  score: number; // 0..1 après pénalités
  predicted: number; // 0..1 maîtrise pondérée par quotas
  variancePenalty: number;
  pacePenalty: number;
  coverage: number; // part des points d'examen couverts par ≥3 tentatives
  mocksAtGreen: number; // examens blancs récents ≥ seuil vert
  weakest: { bucket: string; accuracy: number; weight: number }[];
}

/**
 * predicted = Σ_bucket (précision × poids_examen) / 40
 * pénalités : couverture inégale (variance + buckets jamais travaillés)
 * et lenteur sous chrono (examens blancs).
 * Vert exigé sur ≥3 examens blancs complets, pas sur une seule bonne série.
 */
export function computeReadiness(attempts: AttemptLog[], mocks: MockResult[]): Readiness {
  const stats = bucketStats(attempts);
  const totalWeight = [...BUCKET_WEIGHTS.values()].reduce((a, b) => a + b, 0) || EXAM.totalQuestions;

  let weightedAcc = 0;
  let coveredWeight = 0;
  const perBucket: { bucket: string; accuracy: number; weight: number }[] = [];
  for (const [bucket, weight] of BUCKET_WEIGHTS) {
    const s = stats.get(bucket);
    // bucket jamais travaillé → précision pessimiste (hasard = 25%)
    const acc = s ? s.accuracy : 0.25;
    weightedAcc += acc * weight;
    if (s && s.attempts >= 3) coveredWeight += weight;
    perBucket.push({ bucket, accuracy: acc, weight });
  }
  const predicted = weightedAcc / totalWeight;
  const coverage = coveredWeight / totalWeight;

  // variance de précision entre buckets, pondérée : une couverture inégale coûte
  const mean = predicted;
  const variance =
    perBucket.reduce((acc, b) => acc + b.weight * (b.accuracy - mean) ** 2, 0) / totalWeight;
  const variancePenalty = Math.min(0.1, Math.sqrt(variance) * 0.25);

  // rythme : moyenne des 3 derniers examens blancs vs 67,5 s/question
  const recent = mocks.slice(-3);
  let pacePenalty = 0;
  if (recent.length > 0) {
    const avgMsPerQ =
      recent.reduce((a, m) => a + m.durationMs / Math.max(m.answers.length, 1), 0) / recent.length;
    const over = Math.max(0, avgMsPerQ / TARGET_MS_PER_QUESTION - 0.85);
    pacePenalty = Math.min(0.08, over * 0.15);
  }

  const score = Math.max(0, Math.min(1, predicted - variancePenalty - pacePenalty));

  const greenScore = EXAM.greenThreshold * EXAM.totalQuestions; // 36/40
  const mocksAtGreen = mocks.slice(-EXAM.mocksRequiredForGreen)
    .filter((m) => m.score >= greenScore).length;

  let level: ReadinessLevel = 'red';
  if (
    score >= EXAM.greenThreshold &&
    mocks.length >= EXAM.mocksRequiredForGreen &&
    mocksAtGreen >= EXAM.mocksRequiredForGreen
  )
    level = 'green';
  else if (score >= EXAM.amberThreshold) level = 'amber';

  const weakest = perBucket
    .sort((a, b) => (1 - b.accuracy) * b.weight - (1 - a.accuracy) * a.weight)
    .slice(0, 3);

  return { level, score, predicted, variancePenalty, pacePenalty, coverage, mocksAtGreen, weakest };
}
