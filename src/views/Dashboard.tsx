import { useMemo } from 'react';
import { resetAll, setExplanationLang, useAppState } from '../lib/store';
import { computeReadiness } from '../lib/readiness';
import { themeAccuracy, luckyGuesses, mistakeJournal } from '../lib/stats';
import type { ExplanationLang } from '../lib/types';

const LANGS: { id: ExplanationLang; label: string }[] = [
  { id: 'fr', label: 'Français' },
  { id: 'ar', label: 'العربية' },
  { id: 'en', label: 'English' },
  { id: 'tr', label: 'Türkçe' },
  { id: 'es', label: 'Español' },
  { id: 'pt', label: 'Português' },
  { id: 'ru', label: 'Русский' },
  { id: 'ta', label: 'தமிழ்' },
  { id: 'zh', label: '中文' },
  { id: 'fa', label: 'فارسی' },
];
import { EXAM, THEME_KEYS, THEME_LABELS, SUBTHEME_LABELS, PRINCIPLE_LABELS } from '../lib/examModel';
import { QUESTIONS, connaissance, situations } from '../lib/content';
import { isDue } from '../lib/scheduler';

const LEVEL_TEXT = {
  red: { title: 'Pas encore prêt(e)', advice: 'Continuez les séances ciblées — voici ce qui vous coûte le plus de points :' },
  amber: { title: 'Presque prêt(e)', advice: 'La réussite est probable mais fragile. Consolidez ces points faibles :' },
  green: { title: 'Prêt(e) à réserver l\'examen', advice: 'Score stable sur plusieurs examens blancs. Vous pouvez réserver.' },
} as const;

function bucketLabel(bucket: string): string {
  if (bucket.startsWith('principe:')) return `Principe · ${PRINCIPLE_LABELS[bucket.slice(9)] ?? bucket.slice(9)}`;
  const [theme, sub] = bucket.split(':');
  return `${THEME_LABELS[theme as keyof typeof THEME_LABELS] ?? theme} · ${SUBTHEME_LABELS[sub] ?? sub}`;
}

export default function Dashboard({ go }: { go: (tab: string) => void }) {
  const state = useAppState();
  const readiness = useMemo(
    () => computeReadiness(state.attempts, state.mocks),
    [state.attempts, state.mocks],
  );
  const perTheme = useMemo(() => themeAccuracy(state.attempts), [state.attempts]);
  const dueCount = useMemo(
    () => Object.values(state.cards).filter((c) => isDue(c)).length,
    [state.cards],
  );
  const lucky = useMemo(() => luckyGuesses(state.attempts).length, [state.attempts]);
  const mistakes = useMemo(() => mistakeJournal(state.attempts), [state.attempts]);
  const hasData = state.attempts.length > 0;

  const txt = LEVEL_TEXT[readiness.level];

  return (
    <div>
      <div className={`card gauge ${readiness.level}`}>
        <div className="value">{Math.round(readiness.score * 100)}%</div>
        <div className="label">
          score de préparation — <strong>{txt.title}</strong>
        </div>
        {!hasData && (
          <p className="notice">
            Commencez une séance pour alimenter le score. Il pondère votre précision par le poids
            réel de chaque sous-thème à l'examen ({EXAM.totalQuestions} questions, réussite à{' '}
            {EXAM.passMark}).
          </p>
        )}
        {hasData && (
          <div className="statgrid" style={{ textAlign: 'left' }}>
            <div className="stat">
              <div className="v">{Math.round(readiness.predicted * 100)}%</div>
              <div className="k">maîtrise pondérée quotas</div>
            </div>
            <div className="stat">
              <div className="v">{Math.round(readiness.coverage * 100)}%</div>
              <div className="k">du programme couvert (≥3 essais)</div>
            </div>
            <div className="stat">
              <div className="v">−{(readiness.variancePenalty * 100).toFixed(1)} pt</div>
              <div className="k">pénalité couverture inégale</div>
            </div>
            <div className="stat">
              <div className="v">−{(readiness.pacePenalty * 100).toFixed(1)} pt</div>
              <div className="k">pénalité lenteur sous chrono</div>
            </div>
          </div>
        )}
      </div>

      {hasData && (
        <div className="card">
          <h3 className="mt0">{txt.advice}</h3>
          {readiness.level !== 'green' &&
            readiness.weakest.map((w) => (
              <div className="theme-row" key={w.bucket}>
                <span className="name">{bucketLabel(w.bucket)}</span>
                <span className="bar">
                  <div style={{ width: `${w.accuracy * 100}%`, background: w.accuracy < 0.6 ? 'var(--rouge)' : 'var(--ambre)' }} />
                </span>
                <span className="pct">{Math.round(w.accuracy * 100)}%</span>
              </div>
            ))}
          <p className="notice">
            Vert = ≥{Math.round(EXAM.greenThreshold * 100)}% de préparation <em>et</em>{' '}
            {EXAM.mocksRequiredForGreen} examens blancs complets à ≥
            {EXAM.greenThreshold * EXAM.totalQuestions}/{EXAM.totalQuestions}. Examens blancs
            réussis récemment : {readiness.mocksAtGreen}/{EXAM.mocksRequiredForGreen}.
          </p>
        </div>
      )}

      <button className="btn primary" onClick={() => go('reviser')}>
        📆 À réviser aujourd'hui {dueCount > 0 && <span className="pill-count">{dueCount}</span>}
      </button>
      <button className="btn" onClick={() => go('entrainer')}>🎯 Séance d'entraînement</button>
      <button className="btn" onClick={() => go('examen')}>⏱ Examen blanc (conditions réelles)</button>

      {mistakes.length > 0 && (
        <div className="card">
          <h3 className="mt0">
            📕 Journal d'erreurs <span className="badge premium">Premium</span>
          </h3>
          {mistakes.slice(0, 5).map((m) => (
            <div className="theme-row" key={m.question.id}>
              <span className="name mistake-prompt">{m.question.prompt}</span>
              <span className="pct" style={{ width: 'auto', color: 'var(--rouge)' }}>
                {m.wrong}✗/{m.attempts}
              </span>
            </div>
          ))}
          <button className="btn ghost" onClick={() => go('erreurs')}>
            Rejouer mes erreurs ({mistakes.length})
          </button>
        </div>
      )}

      <div className="card">
        <h3 className="mt0">
          🌍 Langue des explications <span className="badge premium">Premium</span>
        </h3>
        <p className="notice mt0">
          Les questions restent en français, comme à l'examen. Les explications s'affichent dans
          votre langue, avec le texte français en dessous.
        </p>
        <div className="lang-row">
          {LANGS.map((l) => (
            <button
              key={l.id}
              className={`btn lang-chip ${state.settings.explanationLang === l.id ? 'active' : ''}`}
              onClick={() => setExplanationLang(l.id)}
            >
              {l.label}
            </button>
          ))}
        </div>
      </div>

      {hasData && (
        <div className="card">
          <h3 className="mt0">Précision par thème</h3>
          {THEME_KEYS.map((t) => {
            const s = perTheme.get(t);
            return (
              <div className="theme-row" key={t}>
                <span className="name">{THEME_LABELS[t]}</span>
                <span className="bar">
                  <div
                    style={{
                      width: `${(s?.acc ?? 0) * 100}%`,
                      background: (s?.acc ?? 0) >= 0.8 ? 'var(--vert)' : (s?.acc ?? 0) >= 0.6 ? 'var(--ambre)' : 'var(--rouge)',
                    }}
                  />
                </span>
                <span className="pct">{s ? `${Math.round(s.acc * 100)}%` : '—'}</span>
              </div>
            );
          })}
          {(() => {
            const s = perTheme.get('situations');
            return (
              <div className="theme-row">
                <span className="name">Mises en situation</span>
                <span className="bar">
                  <div
                    style={{
                      width: `${(s?.acc ?? 0) * 100}%`,
                      background: (s?.acc ?? 0) >= 0.8 ? 'var(--vert)' : 'var(--ambre)',
                    }}
                  />
                </span>
                <span className="pct">{s ? `${Math.round(s.acc * 100)}%` : '—'}</span>
              </div>
            );
          })()}
          {lucky > 0 && (
            <p className="notice">
              ⚠ {lucky} question(s) réussie(s) « sans être sûr(e) » — elles restent dans la file de
              révision : un coup de chance n'est pas un acquis.
            </p>
          )}
        </div>
      )}

      {state.mocks.length > 0 && (
        <div className="card">
          <h3 className="mt0">Examens blancs</h3>
          {state.mocks.slice(-5).reverse().map((m) => (
            <div className="theme-row" key={m.at}>
              <span className="name">
                {new Date(m.at).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })}
                {m.timedOut && ' · temps écoulé'}
              </span>
              <span className="pct" style={{ width: 'auto', fontWeight: 700, color: m.score >= EXAM.passMark ? 'var(--vert)' : 'var(--rouge)' }}>
                {m.score}/{m.total}
              </span>
            </div>
          ))}
        </div>
      )}

      {hasData && (
        <button
          className="btn ghost"
          onClick={() => {
            if (window.confirm('Effacer toutes vos données d’entraînement (progression, examens blancs) ?'))
              resetAll();
          }}
        >
          Réinitialiser mes données
        </button>
      )}

      <p className="notice center">
        Banque : {connaissance.length} questions officielles · {situations.length} mises en
        situation (entraînement) · {QUESTIONS.filter((q) => q.review).length} en attente de
        vérification.
        <br />
        Application d'entraînement non officielle. Questions de connaissance :{' '}
        Ministère de l'Intérieur (Licence Ouverte). L'examen réel exige aussi le niveau de langue
        (B2 pour la naturalisation) — non couvert ici.
      </p>
    </div>
  );
}
