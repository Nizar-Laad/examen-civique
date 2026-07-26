import { useSyncExternalStore } from 'react';
import type { AttemptLog } from './lib/types';

/**
 * Préférences de la couche présentation (refonte 1a).
 * Volontairement hors de src/lib/ : le moteur n'en dépend jamais.
 * Le streak n'est pas stocké — il est dérivé des attempts (source de vérité).
 */
export type ExamHorizon = 'lt1m' | '1to3m' | 'gt3m' | null;

export interface UiPrefs {
  onboarded: boolean;
  examHorizon: ExamHorizon;
}

const KEY = 'examen-civique-ui-v1';
const DEFAULTS: UiPrefs = { onboarded: false, examHorizon: null };

function load(): UiPrefs {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return { ...DEFAULTS, ...JSON.parse(raw) };
  } catch {
    // corrompu → défauts
  }
  return { ...DEFAULTS };
}

let prefs: UiPrefs = load();
const listeners = new Set<() => void>();

export function setUiPrefs(patch: Partial<UiPrefs>) {
  prefs = { ...prefs, ...patch };
  try {
    localStorage.setItem(KEY, JSON.stringify(prefs));
  } catch {
    // stockage indisponible : préférences non persistées, tant pis
  }
  listeners.forEach((l) => l());
}

export function useUiPrefs(): UiPrefs {
  return useSyncExternalStore(
    (l) => (listeners.add(l), () => listeners.delete(l)),
    () => prefs,
  );
}

/** objectif quotidien selon l'échéance d'examen (20 / 12 / 6 questions) */
export function dailyGoal(h: ExamHorizon): number {
  if (h === 'lt1m') return 20;
  if (h === 'gt3m') return 6;
  return 12;
}

export const HORIZON_PILL: Record<Exclude<ExamHorizon, null>, string> = {
  lt1m: "Examen dans moins d'un mois",
  '1to3m': 'Examen dans 1 à 3 mois',
  gt3m: 'Examen dans plus de 3 mois',
};

function dayKey(t: number): string {
  const d = new Date(t);
  return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
}

/**
 * Streak dérivé : jours consécutifs (finissant aujourd'hui, ou hier si rien
 * encore aujourd'hui) avec au moins une réponse. `last7` = les 7 derniers
 * jours calendaires, du plus ancien au plus récent.
 */
export function streakInfo(attempts: AttemptLog[]): { days: number; last7: boolean[] } {
  const active = new Set(attempts.map((a) => dayKey(a.at)));
  const DAY = 86_400_000;
  const now = Date.now();

  const last7: boolean[] = [];
  for (let i = 6; i >= 0; i--) last7.push(active.has(dayKey(now - i * DAY)));

  let days = 0;
  let cursor = now;
  if (!active.has(dayKey(now))) cursor -= DAY; // aujourd'hui pas encore joué → compter depuis hier
  while (active.has(dayKey(cursor))) {
    days++;
    cursor -= DAY;
  }
  return { days, last7 };
}
