import { useMemo, useRef, useState } from 'react';
import type { Question } from '../lib/types';
import { SUBTHEME_LABELS, PRINCIPLE_LABELS } from '../lib/examModel';
import { shuffledOptionOrder } from '../lib/draw';
import { getState, logAttempt } from '../lib/store';
import { computeReadiness } from '../lib/readiness';
import Explanation from './Explanation';
import OptionList from './OptionList';

/** jours calendaires entre maintenant et une échéance FSRS */
function dueInDays(due: Date | string): number {
  const d = new Date(due);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const target = new Date(d);
  target.setHours(0, 0, 0, 0);
  return Math.max(0, Math.round((target.getTime() - today.getTime()) / 86_400_000));
}

function duePhrase(days: number): string {
  if (days <= 0) return "aujourd'hui";
  if (days === 1) return 'demain';
  return `dans ${days} jours`;
}

interface Answer {
  correct: boolean;
  confident: boolean;
  dueDays: number | null;
}

interface Props {
  queue: Question[];
  onExit: () => void;
  onRestart: () => void;
}

/** Séance d'entraînement plein écran : header / question / footer 3 états (handoff §5-6). */
export default function SessionPlayer({ queue, onExit, onRestart }: Props) {
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [answers, setAnswers] = useState<Answer[]>([]);
  const [finished, setFinished] = useState(false);
  const startRef = useRef(Date.now());
  const readinessBefore = useMemo(
    () =>
      computeReadiness(getState().attempts, getState().mocks, getState().settings.mention).score,
    [],
  );

  const q = queue[index];
  const order = useMemo(() => shuffledOptionOrder(q), [q]);

  function confirm(confident: boolean) {
    if (selected === null || revealed) return;
    const correct = selected === q.correctIndex;
    logAttempt(
      {
        qid: q.id,
        correct,
        confident,
        ms: Date.now() - startRef.current,
        at: Date.now(),
        mode: 'practice',
      },
      q.kind === 'connaissance',
    );
    const card = getState().cards[q.id];
    setAnswers((a) => [
      ...a,
      { correct, confident, dueDays: card ? dueInDays(card.due) : null },
    ]);
    setRevealed(true);
  }

  function next() {
    if (index + 1 >= queue.length) {
      setFinished(true);
      return;
    }
    setIndex((i) => i + 1);
    setSelected(null);
    setRevealed(false);
    startRef.current = Date.now();
  }

  /* ---------- écran de fin ---------- */
  if (finished) {
    const score = answers.filter((a) => a.correct).length;
    const after = computeReadiness(
      getState().attempts,
      getState().mocks,
      getState().settings.mention,
    ).score;
    const delta = Math.round(after * 100) - Math.round(readinessBefore * 100);
    const wrong = answers.filter((a) => !a.correct);
    const guessed = answers.filter((a) => a.correct && !a.confident);
    const parts: string[] = [];
    if (wrong.length > 0) {
      const d = duePhrase(Math.min(...wrong.map((a) => a.dueDays ?? 0)));
      parts.push(
        wrong.length === 1
          ? `La question ratée revient ${d}.`
          : `Les ${wrong.length} questions ratées reviennent ${d}.`,
      );
    }
    if (guessed.length > 0) {
      const d = duePhrase(Math.min(...guessed.map((a) => a.dueDays ?? 2)));
      parts.push(
        guessed.length === 1
          ? `La devinée revient ${d}.`
          : `Les ${guessed.length} devinées reviennent ${d}.`,
      );
    }
    return (
      <div className="done-panel">
        <div className="done-cap">Séance terminée</div>
        <div className="done-score">
          {score}/{answers.length}
        </div>
        <div className="done-sub">bonnes réponses</div>
        <div className="done-delta">
          <div className="t">
            Préparation : {Math.round(after * 100)}%{' '}
            {delta !== 0 && (
              <span className={delta > 0 ? 'gain' : ''}>
                {delta > 0 ? '+' : ''}
                {delta} pts
              </span>
            )}
          </div>
          {parts.length > 0 && <div className="b">{parts.join(' ')}</div>}
        </div>
        <div style={{ flex: 1, minHeight: 24 }} />
        <button className="done-cta" onClick={onRestart}>
          Encore {queue.length} questions
        </button>
        <button className="done-ghost" onClick={onExit}>
          Retour à l'accueil
        </button>
      </div>
    );
  }

  /* ---------- question ---------- */
  const isSituation = q.kind === 'situation';
  const answer = answers[index];
  const verdict = !answer
    ? null
    : !answer.correct
      ? { word: 'Incorrect.', color: 'var(--rouge)' }
      : answer.confident
        ? { word: 'Correct.', color: 'var(--vert)' }
        : { word: 'Correct — mais devinée.', color: 'var(--ambre)' };

  return (
    <div className="sess-shell">
      <div className="sess-head">
        <button className="close-btn" onClick={onExit} aria-label="Quitter la séance">
          ×
        </button>
        <div className="sess-track">
          <div className="sess-fill" style={{ width: `${(index / queue.length) * 100}%` }} />
        </div>
        <span className="sess-count">
          {index + 1} / {queue.length}
        </span>
      </div>

      <div className="sess-body">
        <span className={`qtag ${isSituation ? 'situation' : ''}`}>
          {isSituation
            ? `Mise en situation · ${PRINCIPLE_LABELS[q.principle ?? ''] ?? q.principle}`
            : SUBTHEME_LABELS[q.subTheme] ?? q.theme}
        </span>
        <h2 className="qprompt">{q.prompt}</h2>
        <OptionList
          question={q}
          order={order}
          selected={selected}
          revealed={revealed}
          onSelect={(i) => !revealed && setSelected(i)}
        />
        {revealed && verdict && (
          <div className="reveal">
            <div className="verdict-row">
              <span className="verdict-word" style={{ color: verdict.color }}>
                {verdict.word}
              </span>
              {answer.dueDays !== null && (
                <span className="verdict-due">
                  Revient {duePhrase(answer.dueDays)}
                </span>
              )}
            </div>
            <Explanation question={q} />
          </div>
        )}
      </div>

      <div className="sess-foot">
        {!revealed && selected === null && (
          <button className="foot-disabled" disabled>
            Choisissez une réponse
          </button>
        )}
        {!revealed && selected !== null && (
          <>
            <div className="conf-label">Vous en êtes sûr(e) ?</div>
            <div className="conf-row">
              <button className="btn-sure" onClick={() => confirm(true)}>
                Oui, sûr(e)
              </button>
              <button className="btn-guess" onClick={() => confirm(false)}>
                Je devine
              </button>
            </div>
          </>
        )}
        {revealed && (
          <button className="cta-dark" onClick={next}>
            {index + 1 >= queue.length ? 'Terminer la séance' : 'Question suivante'}
          </button>
        )}
      </div>
    </div>
  );
}
