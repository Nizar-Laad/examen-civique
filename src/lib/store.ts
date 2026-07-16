import { useSyncExternalStore } from 'react';
import type { Card } from 'ts-fsrs';
import type { AttemptLog, MockResult } from './types';
import { newCard, rate } from './scheduler';

export interface AppState {
  version: 1;
  attempts: AttemptLog[];
  cards: Record<string, Card>; // par question de connaissance
  mocks: MockResult[];
}

const KEY = 'examen-civique-v1';
const MAX_ATTEMPTS = 5000;

function load(): AppState {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const s = JSON.parse(raw) as AppState;
      if (s.version === 1) return s;
    }
  } catch {
    // stockage corrompu → repartir de zéro
  }
  return { version: 1, attempts: [], cards: {}, mocks: [] };
}

let state: AppState = load();
const listeners = new Set<() => void>();

function commit(next: AppState) {
  state = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    // quota plein : on tronque l'historique le plus ancien
    state = { ...state, attempts: state.attempts.slice(-1000) };
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* tant pis */ }
  }
  listeners.forEach((l) => l());
}

export function useAppState(): AppState {
  return useSyncExternalStore(
    (l) => (listeners.add(l), () => listeners.delete(l)),
    () => state,
  );
}

export function getState(): AppState {
  return state;
}

/** Enregistre une réponse et met à jour la carte FSRS (connaissance uniquement). */
export function logAttempt(a: AttemptLog, isConnaissance: boolean) {
  const attempts = [...state.attempts, a].slice(-MAX_ATTEMPTS);
  let cards = state.cards;
  if (isConnaissance) {
    const prev = state.cards[a.qid] ?? newCard();
    cards = { ...state.cards, [a.qid]: rate(prev, a.correct, a.confident) };
  }
  commit({ ...state, attempts, cards });
}

export function logMock(m: MockResult) {
  commit({ ...state, mocks: [...state.mocks, m] });
}

export function resetAll() {
  commit({ version: 1, attempts: [], cards: {}, mocks: [] });
}
