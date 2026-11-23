import { useState } from 'react';
import type { ExplanationLang, Mention } from '../lib/types';
import { setExplanationLang, setMention, useAppState } from '../lib/store';
import { setUiPrefs, type ExamHorizon } from '../uiPrefs';

const MODES: { id: Mention; label: string; sub: string }[] = [
  {
    id: 'naturalisation',
    label: 'Naturalisation',
    sub: 'devenir Français(e) — 243 questions officielles',
  },
  {
    id: 'cr',
    label: 'Carte de résident',
    sub: 'carte de 10 ans — 209 questions officielles',
  },
  {
    id: 'csp',
    label: 'Carte de séjour pluriannuelle',
    sub: 'titre de 2 à 4 ans — 191 questions officielles',
  },
];

const MAIN_LANGS: { id: ExplanationLang; native: string; latin: string }[] = [
  { id: 'fr', native: 'Français', latin: 'French' },
  { id: 'ar', native: 'العربية', latin: 'Arabic' },
  { id: 'en', native: 'English', latin: 'English' },
  { id: 'tr', native: 'Türkçe', latin: 'Turkish' },
  { id: 'pt', native: 'Português', latin: 'Portuguese' },
  { id: 'ru', native: 'Русский', latin: 'Russian' },
];
const MORE_LANGS: { id: ExplanationLang; native: string; latin: string }[] = [
  { id: 'es', native: 'Español', latin: 'Spanish' },
  { id: 'ta', native: 'தமிழ்', latin: 'Tamil' },
  { id: 'zh', native: '中文', latin: 'Chinese' },
  { id: 'fa', native: 'فارسی', latin: 'Persian' },
];

const HORIZONS: { id: Exclude<ExamHorizon, null>; label: string; sub: string }[] = [
  { id: 'lt1m', label: "Dans moins d'un mois", sub: 'objectif : 20 questions/jour' },
  { id: '1to3m', label: 'Dans 1 à 3 mois', sub: 'objectif : 12 questions/jour' },
  { id: 'gt3m', label: 'Dans plus de 3 mois', sub: 'objectif : 6 questions/jour' },
];

/** Premier lancement : mode (mention), langue des explications, échéance d'examen. */
export default function Onboarding({ onDone }: { onDone: () => void }) {
  const [step, setStep] = useState<0 | 1 | 2>(0);
  const [showMore, setShowMore] = useState(false);
  const [horizon, setHorizon] = useState<Exclude<ExamHorizon, null>>('1to3m');
  const { settings } = useAppState();

  function finish(h: ExamHorizon) {
    setUiPrefs({ onboarded: true, examHorizon: h });
    onDone();
  }

  if (step === 0) {
    return (
      <div className="ob-panel">
        <div className="tricolor"><i /><i /><i /></div>
        <h1 className="ob-title">Que préparez-vous ?</h1>
        <p className="ob-body">
          Chaque examen a sa propre liste officielle de questions. Vous pourrez changer de mode à
          tout moment depuis l'accueil.
        </p>
        <div className="ob-choices">
          {MODES.map((m) => (
            <button
              key={m.id}
              className={`ob-choice ${settings.mention === m.id ? 'selected' : ''}`}
              onClick={() => setMention(m.id)}
            >
              <span className="label">{m.label}</span>
              <span className="sub">{m.sub}</span>
            </button>
          ))}
        </div>
        <div className="ob-spacer" />
        <button className="ob-cta" onClick={() => setStep(1)}>
          Continuer
        </button>
      </div>
    );
  }

  if (step === 1) {
    const langs = showMore ? [...MAIN_LANGS, ...MORE_LANGS] : MAIN_LANGS;
    return (
      <div className="ob-panel">
        <div className="tricolor"><i /><i /><i /></div>
        <h1 className="ob-title">Choisissez votre langue</h1>
        <p className="ob-body">
          Les questions restent en français, comme à l'examen. Les explications s'affichent dans
          votre langue.
        </p>
        <div className="ob-langgrid">
          {langs.map((l) => (
            <button
              key={l.id}
              className={`ob-cell ${settings.explanationLang === l.id ? 'selected' : ''}`}
              onClick={() => setExplanationLang(l.id)}
            >
              <span className="native">{l.native}</span>
              <span className="latin">{l.latin}</span>
            </button>
          ))}
        </div>
        {!showMore && (
          <button className="ob-more" onClick={() => setShowMore(true)}>
            Autre langue…
          </button>
        )}
        <div className="ob-spacer" />
        <button className="ob-cta" onClick={() => setStep(2)}>
          Continuer
        </button>
      </div>
    );
  }

  return (
    <div className="ob-panel">
      <div className="tricolor"><i /><i /><i /></div>
      <h1 className="ob-title">Quand passez-vous l'examen ?</h1>
      <p className="ob-body">
        Ça nous sert à calculer votre objectif quotidien. Vous pourrez le changer.
      </p>
      <div className="ob-choices">
        {HORIZONS.map((h) => (
          <button
            key={h.id}
            className={`ob-choice ${horizon === h.id ? 'selected' : ''}`}
            onClick={() => setHorizon(h.id)}
          >
            <span className="label">{h.label}</span>
            <span className="sub">{h.sub}</span>
          </button>
        ))}
      </div>
      <div className="ob-spacer" />
      <button className="ob-cta" onClick={() => finish(horizon)}>
        C'est parti
      </button>
      <button className="ob-ghost" onClick={() => finish(null)}>
        Je ne sais pas encore
      </button>
    </div>
  );
}
