import { useMemo } from 'react';
import type { Question } from '../lib/types';
import { setMention, useAppState } from '../lib/store';
import { computeReadiness } from '../lib/readiness';
import { mistakeJournal } from '../lib/stats';
import {
  EXAM,
  MENTIONS,
  MENTION_SHORT,
  SUBTHEME_LABELS,
  THEME_LABELS,
  PRINCIPLE_LABELS,
} from '../lib/examModel';
import { BANKS, situations } from '../lib/content';
import { buildDailyQueue, dueQuestions, bucketQueue } from '../sessionQueues';
import { useUiPrefs, dailyGoal, streakInfo, HORIZON_PILL } from '../uiPrefs';

const LEVEL_COLOR = { red: 'var(--rouge)', amber: 'var(--ambre)', green: 'var(--vert)' } as const;

function bucketLabel(bucket: string): string {
  if (bucket.startsWith('principe:'))
    return PRINCIPLE_LABELS[bucket.slice(9)] ?? bucket.slice(9);
  const [theme, sub] = bucket.split(':');
  return `${SUBTHEME_LABELS[sub] ?? sub} · ${THEME_LABELS[theme as keyof typeof THEME_LABELS] ?? theme}`;
}

interface Props {
  onStartSession: (queue: Question[]) => void;
  onOpenExam: () => void;
  onOpenErrors: () => void;
  onOpenProgress: () => void;
}

/** Accueil 1a, multi-mentions : le sélecteur de mode pilote tout l'écran. */
export default function Home({ onStartSession, onOpenExam, onOpenErrors, onOpenProgress }: Props) {
  const state = useAppState();
  const prefs = useUiPrefs();
  const mention = state.settings.mention;
  const bank = BANKS[mention];
  const readiness = useMemo(
    () => computeReadiness(state.attempts, state.mocks, mention),
    [state.attempts, state.mocks, mention],
  );
  const goal = dailyGoal(prefs.examHorizon);
  const queue = useMemo(
    () => buildDailyQueue(mention, goal),
    [mention, goal, state.attempts.length],
  );
  const streak = useMemo(() => streakInfo(state.attempts), [state.attempts]);
  const mistakes = useMemo(
    () => mistakeJournal(state.attempts, mention).length,
    [state.attempts, mention],
  );

  const composition = useMemo(() => {
    const dueIds = new Set(dueQuestions(mention).map((q) => q.id));
    const due = queue.filter((q) => dueIds.has(q.id));
    const rest = queue.filter((q) => !dueIds.has(q.id));
    const sits = rest.filter((q) => q.kind === 'situation');
    const know = rest.filter((q) => q.kind === 'connaissance');
    const bySub = new Map<string, number>();
    for (const q of know) bySub.set(q.subTheme, (bySub.get(q.subTheme) ?? 0) + 1);
    const top = [...bySub].sort((a, b) => b[1] - a[1])[0];
    const parts: string[] = [];
    if (due.length) parts.push(`${due.length} à réviser`);
    if (top) parts.push(`${top[1]} ${(SUBTHEME_LABELS[top[0]] ?? top[0]).toLowerCase()}`);
    const others = know.length - (top?.[1] ?? 0);
    if (others > 0) parts.push(`${others} autres`);
    if (sits.length) parts.push(`${sits.length} mise${sits.length > 1 ? 's' : ''} en situation`);
    return parts.join(' · ');
  }, [queue, mention]);

  const pct = Math.round(readiness.score * 100);
  const level = readiness.level;
  const color = LEVEL_COLOR[level];
  const hasData = state.attempts.length > 0;
  const mocksLeft = EXAM.mocksRequiredForGreen - readiness.mocksAtGreen;

  const verdictH =
    level === 'green' ? 'Prêt à réserver.' : level === 'amber' ? 'Presque prêt.' : 'Pas encore prêt.';
  const verdictSub = !hasData
    ? "Commencez votre première séance : le score s'ajuste à chaque réponse."
    : level === 'green'
      ? 'Score stable sur plusieurs examens blancs. Vous pouvez réserver.'
      : level === 'amber'
        ? `Vous passeriez probablement, mais c'est fragile. Encore ${mocksLeft} examen${mocksLeft > 1 ? 's' : ''} blanc${mocksLeft > 1 ? 's' : ''} réussi${mocksLeft > 1 ? 's' : ''}.`
        : 'Les séances ciblées travaillent là où vous perdez des points.';

  return (
    <div className="page">
      <header className="hero">
        <div className="hero-top">
          <span className="flag-chip"><i /><i /><i /></span>
          <span className="hero-brand">Examen civique</span>
          {prefs.examHorizon && (
            <button className="countdown-pill" onClick={onOpenProgress}>
              {HORIZON_PILL[prefs.examHorizon]}
            </button>
          )}
        </div>

        <div className="mode-row" role="tablist" aria-label="Mention préparée">
          {MENTIONS.map((m) => (
            <button
              key={m}
              role="tab"
              aria-selected={mention === m}
              className={`mode-chip ${mention === m ? 'active' : ''}`}
              onClick={() => setMention(m)}
            >
              {MENTION_SHORT[m]}
            </button>
          ))}
        </div>

        <div className="dial-row">
          <div
            className="ring"
            style={{
              background: `conic-gradient(${color} 0turn ${readiness.score}turn, rgba(255,255,255,.14) ${readiness.score}turn 1turn)`,
            }}
          >
            <div className="ring-inner">
              <div>
                <div className="ring-val">
                  {pct}
                  <span className="pct">%</span>
                </div>
                <div className="ring-cap">PRÉPARATION</div>
              </div>
            </div>
          </div>
          <div className="verdict">
            <div className="verdict-h">{verdictH}</div>
            <div className="verdict-sub">{verdictSub}</div>
          </div>
        </div>
      </header>

      <section className="session-card">
        <div className="eyebrow-row">
          <span className="eyebrow">VOTRE SÉANCE DU JOUR</span>
          <span className="sess-time">~{Math.max(2, Math.round(queue.length * 0.75))} min</span>
        </div>
        <h2 className="sess-title">
          {queue.length} questions, choisies là où vous perdez des points
        </h2>
        {composition && <p className="sess-comp">{composition}</p>}
        <button className="cta-primary" onClick={() => onStartSession(queue)}>
          Commencer
        </button>
      </section>

      <div className="streak-strip">
        <span className="streak-label">
          {streak.days} jour{streak.days > 1 ? 's' : ''} d'affilée
        </span>
        {streak.last7.map((done, i) => (
          <span key={i} className={`streak-sq ${done ? 'done' : ''}`} />
        ))}
      </div>

      <div className="tile-grid">
        <button className="tile" onClick={onOpenExam}>
          <span className="tile-ico exam">45'</span>
          <div className="tile-title">Examen blanc</div>
          <div className="tile-sub">40 q · conditions réelles</div>
        </button>
        <button className="tile" onClick={onOpenErrors}>
          <span className="tile-ico err">{mistakes}</span>
          <div className="tile-title">Mes erreurs</div>
          <div className="tile-sub">à rejouer</div>
        </button>
      </div>

      {hasData && readiness.weakest.length > 0 && (
        <section className="weak-card">
          <h3 className="weak-head">Ce qui vous coûte le plus de points</h3>
          <p className="weak-hint">Classé par points perdus à l'examen réel, pas par score.</p>
          {readiness.weakest.map((w) => {
            const cost = Math.round((1 - w.accuracy) * w.weight);
            return (
              <button
                key={w.bucket}
                className="weak-row"
                onClick={() => onStartSession(bucketQueue(mention, w.bucket))}
              >
                <span className="weak-main">
                  <div className="weak-name">{bucketLabel(w.bucket)}</div>
                  <div className="weak-cost">≈{cost} point{cost > 1 ? 's' : ''} perdu{cost > 1 ? 's' : ''} sur 40</div>
                </span>
                <span className="weak-track">
                  <span
                    className="weak-fill"
                    style={{
                      display: 'block',
                      width: `${w.accuracy * 100}%`,
                      background: w.accuracy < 0.6 ? 'var(--rouge)' : 'var(--ambre)',
                    }}
                  />
                </span>
                <span className="weak-pct">{Math.round(w.accuracy * 100)}%</span>
              </button>
            );
          })}
        </section>
      )}

      <p className="legal">
        Application d'entraînement non officielle. Questions de connaissance : Ministère de
        l'Intérieur (Licence Ouverte) — {bank.connaissance.length} officielles pour cette mention,{' '}
        {situations.length} mises en situation d'entraînement. Le niveau de langue requis n'est pas
        couvert.
      </p>
    </div>
  );
}
