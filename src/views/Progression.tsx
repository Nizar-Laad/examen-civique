import { useMemo } from 'react';
import { resetAll, useAppState } from '../lib/store';
import { computeReadiness, mocksOf } from '../lib/readiness';
import { themeAccuracy, luckyGuesses } from '../lib/stats';
import { EXAM, MENTION_LABELS, THEME_KEYS, THEME_LABELS } from '../lib/examModel';

function fillColor(acc: number): string {
  if (acc >= 0.8) return 'var(--vert)';
  if (acc >= 0.6) return 'var(--ambre)';
  return 'var(--rouge)';
}

/** Progression (handoff §4) : précision par thème, examens blancs, pénalités, devinées. */
export default function Progression() {
  const state = useAppState();
  const mention = state.settings.mention;
  const readiness = useMemo(
    () => computeReadiness(state.attempts, state.mocks, mention),
    [state.attempts, state.mocks, mention],
  );
  const perTheme = useMemo(
    () => themeAccuracy(state.attempts, mention),
    [state.attempts, mention],
  );
  const lucky = useMemo(() => luckyGuesses(state.attempts).length, [state.attempts]);
  const myMocks = useMemo(() => mocksOf(state.mocks, mention), [state.mocks, mention]);

  const rows = [
    ...THEME_KEYS.map((t) => ({ key: t as string, label: THEME_LABELS[t] })),
    { key: 'situations', label: 'Mises en situation' },
  ];

  const stats: { label: string; value: string }[] = [
    { label: 'Maîtrise pondérée par les quotas', value: `${Math.round(readiness.predicted * 100)}%` },
    { label: 'Programme couvert (≥3 essais)', value: `${Math.round(readiness.coverage * 100)}%` },
    { label: 'Pénalité couverture inégale', value: `−${(readiness.variancePenalty * 100).toFixed(1)} pt` },
    { label: 'Pénalité lenteur sous chrono', value: `−${(readiness.pacePenalty * 100).toFixed(1)} pt` },
  ];

  return (
    <div className="page page-pad" style={{ paddingTop: 56 }}>
      <h1 className="prog-title">Ma progression</h1>
      <p className="prog-sub">
        Mode : <strong>{MENTION_LABELS[mention]}</strong>. Le vert n'arrive qu'à 90 % de
        préparation <em>et</em> 3 examens blancs à 36/40 ou plus.
      </p>

      <section className="pcard">
        <h3 className="pcard-head">Précision par thème</h3>
        <div style={{ marginTop: 6 }}>
          {rows.map((r) => {
            const s = perTheme.get(r.key);
            const acc = s?.acc ?? 0;
            return (
              <div className="theme-row2" key={r.key}>
                <span className="name">{r.label}</span>
                <span className="track">
                  <span
                    className="fill"
                    style={{ display: 'block', width: `${acc * 100}%`, background: fillColor(acc) }}
                  />
                </span>
                <span className="pct">{s ? `${Math.round(acc * 100)}%` : '—'}</span>
              </div>
            );
          })}
        </div>
      </section>

      <section className="pcard">
        <h3 className="pcard-head">Détail du score</h3>
        {stats.map((s) => (
          <div className="mock-row" key={s.label}>
            <span>{s.label}</span>
            <span className="score" style={{ color: 'var(--ink)' }}>{s.value}</span>
          </div>
        ))}
      </section>

      {myMocks.length > 0 && (
        <section className="pcard">
          <h3 className="pcard-head">Examens blancs</h3>
          <p className="pcard-sub">Seuil de réussite : {EXAM.passMark}/40</p>
          {myMocks
            .slice(-8)
            .reverse()
            .map((m) => (
              <div className="mock-row" key={m.at}>
                <span>
                  {new Date(m.at).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })}
                  {m.timedOut && ' · temps écoulé'}
                </span>
                <span
                  className="score"
                  style={{ color: m.score >= EXAM.passMark ? 'var(--vert)' : 'var(--rouge)' }}
                >
                  {m.score}/{m.total}
                </span>
              </div>
            ))}
        </section>
      )}

      {lucky > 0 && (
        <section className="notice-amber">
          <div className="t">
            {lucky} bonne{lucky > 1 ? 's' : ''} réponse{lucky > 1 ? 's' : ''} « pas sûr(e) »
          </div>
          <div className="b">
            Elles restent dans votre file de révision. Deviner juste n'est pas savoir.
          </div>
        </section>
      )}

      <button
        className="reset-link"
        onClick={() => {
          if (window.confirm('Effacer toutes vos données d’entraînement (progression, examens blancs) ?'))
            resetAll();
        }}
      >
        Réinitialiser mes données
      </button>
    </div>
  );
}
