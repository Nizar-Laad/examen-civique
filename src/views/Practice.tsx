import { useEffect, useMemo, useState } from 'react';
import type { Question, ThemeKey } from '../lib/types';
import { THEME_KEYS, THEME_LABELS } from '../lib/examModel';
import { byTheme, situations } from '../lib/content';
import { drawPractice } from '../lib/draw';
import { getState, logAttempt, useAppState } from '../lib/store';
import { isDue } from '../lib/scheduler';
import { byId } from '../lib/content';
import { mistakeJournal } from '../lib/stats';
import QuestionPlay from '../components/QuestionPlay';

const SESSION_SIZE = 10;

export type Selection = ThemeKey | 'situations' | 'cible' | 'revision' | 'erreurs';

export default function Practice({ initial }: { initial?: Selection }) {
  const [selection, setSelection] = useState<Selection | null>(initial ?? null);
  const [queue, setQueue] = useState<Question[]>([]);
  const [index, setIndex] = useState(0);
  const [answered, setAnswered] = useState(false);
  const [score, setScore] = useState(0);
  const state = useAppState();

  const dueCount = useMemo(
    () => Object.entries(state.cards).filter(([, c]) => isDue(c)).length,
    [state.cards],
  );
  const mistakeCount = useMemo(() => mistakeJournal(state.attempts).length, [state.attempts]);

  // ouverture directe (onglet Réviser) : lancer la séance sans clic supplémentaire
  useEffect(() => {
    if (initial) start(initial);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initial]);

  function start(sel: Selection) {
    const s = getState();
    let qs: Question[];
    if (sel === 'revision') {
      qs = Object.entries(s.cards)
        .filter(([, c]) => isDue(c))
        .map(([qid]) => byId.get(qid)!)
        .filter(Boolean)
        .slice(0, SESSION_SIZE * 2);
    } else if (sel === 'erreurs') {
      qs = mistakeJournal(s.attempts)
        .slice(0, SESSION_SIZE)
        .map((e) => e.question);
    } else if (sel === 'cible') {
      qs = drawPractice(s.attempts, SESSION_SIZE);
    } else {
      qs = drawPractice(s.attempts, SESSION_SIZE, sel);
    }
    setSelection(sel);
    setQueue(qs);
    setIndex(0);
    setScore(0);
    setAnswered(false);
  }

  if (selection === null || queue.length === 0) {
    return (
      <div>
        <h2>Entraînement</h2>
        {selection !== null && queue.length === 0 && (
          <div className="card notice">Rien à réviser dans cette sélection pour le moment.</div>
        )}
        <button className="btn primary" onClick={() => start('cible')}>
          🎯 Séance ciblée (points faibles × poids examen)
        </button>
        <button className="btn" onClick={() => start('revision')}>
          📆 À réviser aujourd'hui {dueCount > 0 && <span className="pill-count">{dueCount}</span>}
        </button>
        <button className="btn" onClick={() => start('erreurs')}>
          📕 Mes erreurs{' '}
          {mistakeCount > 0 && <span className="pill-count">{mistakeCount}</span>}{' '}
          <span className="badge premium">Premium</span>
        </button>
        <h3>Par thème</h3>
        {THEME_KEYS.map((t) => (
          <button key={t} className="btn" onClick={() => start(t)}>
            {THEME_LABELS[t]} <span className="notice">({byTheme[t].length} questions)</span>
          </button>
        ))}
        <button className="btn" onClick={() => start('situations')}>
          Mises en situation <span className="notice">({situations.length} questions)</span>
        </button>
      </div>
    );
  }

  if (index >= queue.length) {
    return (
      <div className="card center">
        <h2>Séance terminée</h2>
        <div className="result-score">{score}/{queue.length}</div>
        <button className="btn primary" onClick={() => setSelection(null)}>Nouvelle séance</button>
      </div>
    );
  }

  const q = queue[index];
  return (
    <div>
      <div className="progress-track">
        <div className="progress-fill" style={{ width: `${(index / queue.length) * 100}%` }} />
      </div>
      <QuestionPlay
        key={q.id + index}
        question={q}
        mode="practice"
        onDone={(_chosen, correct, ms, confident) => {
          logAttempt(
            { qid: q.id, correct, confident, ms, at: Date.now(), mode: 'practice' },
            q.kind === 'connaissance',
          );
          if (correct) setScore((s) => s + 1);
          setAnswered(true);
        }}
      />
      {answered && (
        <button
          className="btn primary"
          onClick={() => {
            setIndex((i) => i + 1);
            setAnswered(false);
          }}
        >
          {index + 1 < queue.length ? 'Question suivante' : 'Terminer la séance'}
        </button>
      )}
    </div>
  );
}
