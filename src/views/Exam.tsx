import { useEffect, useRef, useState } from 'react';
import type { ExamAnswer, Question } from '../lib/types';
import { EXAM } from '../lib/examModel';
import { drawExam } from '../lib/draw';
import { logAttempt, logMock } from '../lib/store';
import QuestionPlay from '../components/QuestionPlay';
import { PRINCIPLE_LABELS } from '../lib/examModel';

type Phase = 'intro' | 'running' | 'done';

interface Draft {
  chosenIndex: number | null;
  ms: number;
}

export default function Exam() {
  const [phase, setPhase] = useState<Phase>('intro');
  const [questions, setQuestions] = useState<Question[]>([]);
  const [index, setIndex] = useState(0);
  const [drafts, setDrafts] = useState<Draft[]>([]);
  const [remaining, setRemaining] = useState(EXAM.durationMs);
  const [result, setResult] = useState<{ answers: ExamAnswer[]; timedOut: boolean } | null>(null);
  const startedAt = useRef(0);
  const enteredQuestionAt = useRef(0);
  const draftsRef = useRef<Draft[]>([]);
  const questionsRef = useRef<Question[]>([]);
  draftsRef.current = drafts;
  questionsRef.current = questions;

  function start() {
    const qs = drawExam();
    setQuestions(qs);
    setDrafts(qs.map(() => ({ chosenIndex: null, ms: 0 })));
    setIndex(0);
    setRemaining(EXAM.durationMs);
    startedAt.current = Date.now();
    enteredQuestionAt.current = Date.now();
    setPhase('running');
  }

  function bankTime(i: number) {
    setDrafts((d) => {
      const next = [...d];
      next[i] = { ...next[i], ms: next[i].ms + (Date.now() - enteredQuestionAt.current) };
      return next;
    });
    enteredQuestionAt.current = Date.now();
  }

  function finish(timedOut: boolean) {
    const qs = questionsRef.current;
    const ds = draftsRef.current;
    const answers: ExamAnswer[] = qs.map((q, i) => ({
      qid: q.id,
      chosenIndex: ds[i].chosenIndex,
      correct: ds[i].chosenIndex === q.correctIndex,
      ms: ds[i].ms,
    }));
    const durationMs = Date.now() - startedAt.current;
    const now = Date.now();
    for (const a of answers) {
      const q = qs.find((x) => x.id === a.qid)!;
      logAttempt(
        { qid: a.qid, correct: a.correct, ms: a.ms, at: now, mode: 'exam' },
        q.kind === 'connaissance',
      );
    }
    logMock({
      at: now,
      score: answers.filter((a) => a.correct).length,
      total: qs.length,
      durationMs,
      timedOut,
      answers,
    });
    setResult({ answers, timedOut });
    setPhase('done');
  }

  useEffect(() => {
    if (phase !== 'running') return;
    const t = setInterval(() => {
      const left = EXAM.durationMs - (Date.now() - startedAt.current);
      if (left <= 0) {
        clearInterval(t);
        finish(true);
      } else setRemaining(left);
    }, 1000);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  if (phase === 'intro') {
    return (
      <div>
        <h2>Examen blanc</h2>
        <div className="card">
          <p className="mt0">
            <strong>Conditions réelles :</strong> 40 questions ({EXAM.connaissanceCount} connaissances
            + {EXAM.situationCount} mises en situation), {EXAM.durationMs / 60000} minutes, réussite
            à {EXAM.passMark}/40. Pas de correction avant la fin.
          </p>
          <p className="notice">
            Les questions de connaissance sont tirées de la liste officielle selon les quotas par
            thème. Les mises en situation sont du contenu d'entraînement, non officiel.
          </p>
          <button className="btn primary" onClick={start}>Commencer l'examen blanc</button>
        </div>
      </div>
    );
  }

  if (phase === 'done' && result) {
    const score = result.answers.filter((a) => a.correct).length;
    // banque incomplète → seuil proportionnel (80 %), sinon le vrai 32/40
    const passMark =
      questions.length === EXAM.totalQuestions
        ? EXAM.passMark
        : Math.ceil((EXAM.passMark / EXAM.totalQuestions) * questions.length);
    const passed = score >= passMark;
    const missed = questions
      .map((q, i) => ({ q, a: result.answers[i] }))
      .filter(({ a }) => !a.correct);
    return (
      <div>
        <h2>Résultat</h2>
        <div className="card center">
          <div className={`result-score ${passed ? 'pass' : 'fail'}`}>{score}/{questions.length}</div>
          <p className="mt0">
            {passed ? 'Réussi' : 'Échoué'} — seuil {passMark}/{questions.length}
            {result.timedOut && ' · temps écoulé'}
          </p>
        </div>
        {missed.length > 0 && <h3>À revoir ({missed.length})</h3>}
        {missed.map(({ q, a }) => (
          <div className="card" key={q.id}>
            {q.kind === 'situation' && q.principle && (
              <span className="badge principle">{PRINCIPLE_LABELS[q.principle] ?? q.principle}</span>
            )}
            <p className="prompt">{q.prompt}</p>
            {a.chosenIndex !== null ? (
              <p>
                Votre réponse : <span style={{ color: 'var(--rouge)' }}>{q.options[a.chosenIndex]}</span>
              </p>
            ) : (
              <p style={{ color: 'var(--rouge)' }}>Sans réponse</p>
            )}
            <p>
              Bonne réponse : <strong style={{ color: 'var(--vert)' }}>{q.options[q.correctIndex]}</strong>
            </p>
            <div className={`explanation ${q.kind === 'situation' ? 'principle-box' : ''}`}>
              {q.explanation.fr}
            </div>
          </div>
        ))}
        <button className="btn primary" onClick={() => setPhase('intro')}>Refaire un examen blanc</button>
      </div>
    );
  }

  const q = questions[index];
  const minutes = Math.floor(remaining / 60000);
  const seconds = Math.floor((remaining % 60000) / 1000);
  const answeredCount = drafts.filter((d) => d.chosenIndex !== null).length;

  return (
    <div>
      <div className="topbar">
        <span>
          Question {index + 1}/{questions.length} · {answeredCount} répondues
        </span>
        <span className={`timer ${remaining < 5 * 60000 ? 'low' : ''}`}>
          {minutes}:{String(seconds).padStart(2, '0')}
        </span>
      </div>
      <div className="progress-track">
        <div className="progress-fill" style={{ width: `${(answeredCount / questions.length) * 100}%` }} />
      </div>
      <QuestionPlay
        key={q.id}
        question={q}
        mode="exam"
        initialChoice={drafts[index].chosenIndex}
        onSelect={(chosen) =>
          setDrafts((d) => {
            const next = [...d];
            next[index] = { ...next[index], chosenIndex: chosen };
            return next;
          })
        }
        onDone={() => {}}
      />
      <div className="confidence-row">
        <button
          className="btn"
          disabled={index === 0}
          onClick={() => {
            bankTime(index);
            setIndex((i) => i - 1);
          }}
        >
          ← Précédente
        </button>
        {index + 1 < questions.length ? (
          <button
            className="btn"
            onClick={() => {
              bankTime(index);
              setIndex((i) => i + 1);
            }}
          >
            Suivante →
          </button>
        ) : (
          <button
            className="btn primary"
            onClick={() => {
              bankTime(index);
              finish(false);
            }}
          >
            Terminer
          </button>
        )}
      </div>
      {answeredCount === questions.length && index + 1 < questions.length && (
        <button
          className="btn ghost"
          onClick={() => {
            bankTime(index);
            finish(false);
          }}
        >
          Tout est répondu — terminer maintenant
        </button>
      )}
    </div>
  );
}
