import { useEffect, useRef, useState } from 'react';
import type { ExamAnswer, Question } from '../lib/types';
import { EXAM, MENTION_LABELS, SUBTHEME_LABELS, PRINCIPLE_LABELS } from '../lib/examModel';
import { drawExam, shuffledOptionOrder } from '../lib/draw';
import { mocksOf } from '../lib/readiness';
import { getState, logAttempt, logMock, useAppState } from '../lib/store';
import OptionList from '../components/OptionList';
import Explanation from '../components/Explanation';

type Phase = 'intro' | 'running' | 'done';

interface Draft {
  chosenIndex: number | null;
  ms: number;
}

interface Props {
  onClose: () => void;
  onReplay: (questions: Question[]) => void;
}

/** Examen blanc (handoff §7-9) : intro fiche, mode examen blanc sur blanc, résultat héro. */
export default function Exam({ onClose, onReplay }: Props) {
  const mention = useAppState().settings.mention;
  const [phase, setPhase] = useState<Phase>('intro');
  const [questions, setQuestions] = useState<Question[]>([]);
  const [orders, setOrders] = useState<number[][]>([]);
  const [index, setIndex] = useState(0);
  const [drafts, setDrafts] = useState<Draft[]>([]);
  const [remaining, setRemaining] = useState(EXAM.durationMs);
  const [result, setResult] = useState<{ answers: ExamAnswer[]; timedOut: boolean } | null>(null);
  const [openMiss, setOpenMiss] = useState<Set<string>>(new Set());
  const startedAt = useRef(0);
  const enteredQuestionAt = useRef(0);
  const draftsRef = useRef<Draft[]>([]);
  const questionsRef = useRef<Question[]>([]);
  draftsRef.current = drafts;
  questionsRef.current = questions;

  function start() {
    const qs = drawExam(mention);
    setQuestions(qs);
    setOrders(qs.map((q) => shuffledOptionOrder(q)));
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

  function goTo(i: number) {
    bankTime(index);
    setIndex(i);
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
      mention,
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

  /* ---------- intro ---------- */
  if (phase === 'intro') {
    return (
      <div className="exam-intro">
        <button className="close-btn" onClick={onClose} aria-label="Fermer">
          ×
        </button>
        <h1 className="exam-title">Examen blanc</h1>
        <p className="exam-body">
          Mode : <strong>{MENTION_LABELS[mention]}</strong>. Comme le vrai : aucune correction
          avant la fin, le chrono ne s'arrête pas.
        </p>
        <div className="facts-card">
          <div className="fact-row">
            <span className="fact-val">{EXAM.totalQuestions}</span>
            <span className="fact-label">
              questions — {EXAM.connaissanceCount} connaissances, {EXAM.situationCount} mises en
              situation
            </span>
          </div>
          <div className="fact-row">
            <span className="fact-val">{EXAM.durationMs / 60000}</span>
            <span className="fact-label">minutes, sans pause</span>
          </div>
          <div className="fact-row">
            <span className="fact-val">{EXAM.passMark}</span>
            <span className="fact-label">bonnes réponses pour réussir</span>
          </div>
          <div className="fact-row">
            <span className="fact-val">0</span>
            <span className="fact-label">correction avant la fin</span>
          </div>
        </div>
        <div style={{ flex: 1, minHeight: 22 }} />
        <button className="cta-primary" style={{ padding: 17, borderRadius: 16 }} onClick={start}>
          Lancer le chrono
        </button>
      </div>
    );
  }

  /* ---------- résultat ---------- */
  if (phase === 'done' && result) {
    const score = result.answers.filter((a) => a.correct).length;
    const passMark =
      questions.length === EXAM.totalQuestions
        ? EXAM.passMark
        : Math.ceil((EXAM.passMark / EXAM.totalQuestions) * questions.length);
    const passed = score >= passMark;
    const greenScore = EXAM.greenThreshold * EXAM.totalQuestions;
    const recentGreen = mocksOf(getState().mocks, mention)
      .slice(-EXAM.mocksRequiredForGreen)
      .filter((m) => m.score >= greenScore).length;
    const missed = questions
      .map((q, i) => ({ q, a: result.answers[i] }))
      .filter(({ a }) => !a.correct);

    return (
      <div className="res-scroll">
        <div className="res-hero">
          <div className="res-eyebrow">RÉSULTAT · EXAMEN BLANC</div>
          <div className="res-score">
            {score}
            <span className="of">/{questions.length}</span>
          </div>
          <span className={`res-pill ${passed ? '' : 'fail'}`}>
            {passed ? 'Réussi' : 'Échoué'} — seuil {passMark}/{questions.length}
            {result.timedOut && ' · temps écoulé'}
          </span>
          <p className="res-gate">
            {score >= greenScore
              ? `${recentGreen}${recentGreen === 1 ? 'er' : 'e'} examen blanc réussi sur les ${EXAM.mocksRequiredForGreen} nécessaires pour passer au vert.`
              : `Le vert exige ${EXAM.mocksRequiredForGreen} examens blancs à ${greenScore}/${EXAM.totalQuestions} ou plus.`}
          </p>
        </div>
        <div className="res-body">
          {missed.length > 0 && (
            <h3 className="res-head">
              {missed.length === 1 ? 'La question à revoir' : `Les ${missed.length} à revoir`}
            </h3>
          )}
          {missed.map(({ q, a }) => (
            <div className="miss-card" key={q.id}>
              <div className="miss-eyebrow">
                {q.kind === 'situation'
                  ? `Mise en situation · ${PRINCIPLE_LABELS[q.principle ?? ''] ?? q.principle}`
                  : SUBTHEME_LABELS[q.subTheme] ?? q.theme}
              </div>
              <div className="miss-prompt">{q.prompt}</div>
              <div className="miss-ans bad">
                <span className="x">✗</span>
                <span>{a.chosenIndex !== null ? q.options[a.chosenIndex] : 'Sans réponse'}</span>
              </div>
              <div className="miss-ans good">
                <span className="v">✓</span>
                <span>{q.options[q.correctIndex]}</span>
              </div>
              {openMiss.has(q.id) ? (
                <div style={{ marginTop: 10 }}>
                  <Explanation question={q} />
                </div>
              ) : (
                <button
                  className="miss-toggle"
                  onClick={() => setOpenMiss((s) => new Set(s).add(q.id))}
                >
                  Voir l'explication
                </button>
              )}
            </div>
          ))}
          {missed.length > 0 && (
            <button className="cta-primary" onClick={() => onReplay(missed.map((m) => m.q))}>
              Rejouer ces {missed.length} question{missed.length > 1 ? 's' : ''}
            </button>
          )}
          <button className="res-secondary" onClick={onClose}>
            Retour à l'accueil
          </button>
        </div>
      </div>
    );
  }

  /* ---------- épreuve ---------- */
  const q = questions[index];
  const minutes = Math.floor(remaining / 60000);
  const seconds = Math.floor((remaining % 60000) / 1000);
  const selected = drafts[index]?.chosenIndex ?? null;
  const isLast = index + 1 >= questions.length;

  return (
    <div className="exam-shell">
      <div className="exam-head">
        <div className="exam-head-row">
          <span style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <button
              className="close-btn"
              style={{ width: 28, height: 28, fontSize: 15 }}
              aria-label="Abandonner l'examen"
              onClick={() => {
                if (window.confirm("Abandonner l'examen blanc ? Cette tentative ne sera pas comptée."))
                  onClose();
              }}
            >
              ×
            </button>
            <span className="exam-qnum">
              Question {index + 1} <span className="of">/ {questions.length}</span>
            </span>
          </span>
          <span className={`exam-clock ${remaining < 5 * 60000 ? 'low' : ''}`}>
            <span className="clock-dot" />
            {minutes}:{String(seconds).padStart(2, '0')}
          </span>
        </div>
        <div className="tickbar">
          {questions.map((_, i) => (
            <button
              key={i}
              className={`tick ${i === index ? 'current' : drafts[i]?.chosenIndex !== null ? 'answered' : ''}`}
              onClick={() => goTo(i)}
              aria-label={`Question ${i + 1}`}
            />
          ))}
        </div>
      </div>

      <div className="exam-body-scroll">
        <span className={`qtag ${q.kind === 'situation' ? 'situation' : ''}`}>
          {q.kind === 'situation'
            ? `Mise en situation · ${PRINCIPLE_LABELS[q.principle ?? ''] ?? q.principle}`
            : SUBTHEME_LABELS[q.subTheme] ?? q.theme}
        </span>
        <h2 className="qprompt">{q.prompt}</h2>
        <OptionList
          question={q}
          order={orders[index]}
          selected={selected}
          revealed={false}
          onSelect={(chosen) =>
            setDrafts((d) => {
              const next = [...d];
              next[index] = { ...next[index], chosenIndex: chosen };
              return next;
            })
          }
        />
      </div>

      <div className="exam-foot">
        {index > 0 && (
          <button className="back-btn" onClick={() => goTo(index - 1)} aria-label="Précédente">
            ←
          </button>
        )}
        <button
          className="cta-primary"
          onClick={() => {
            if (isLast) {
              bankTime(index);
              finish(false);
            } else goTo(index + 1);
          }}
        >
          {isLast ? 'Terminer' : selected === null ? 'Passer sans répondre' : 'Question suivante'}
        </button>
      </div>
    </div>
  );
}
