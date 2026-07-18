import { useState } from 'react';
import Dashboard from './views/Dashboard';
import Practice, { type Selection } from './views/Practice';
import Exam from './views/Exam';
import { useAppState } from './lib/store';
import { isDue } from './lib/scheduler';

type Tab = 'accueil' | 'reviser' | 'entrainer' | 'examen';

const TABS: { id: Tab; ico: string; label: string }[] = [
  { id: 'accueil', ico: '🏠', label: 'Accueil' },
  { id: 'reviser', ico: '📆', label: 'Réviser' },
  { id: 'entrainer', ico: '🎯', label: 'Entraîner' },
  { id: 'examen', ico: '⏱', label: 'Examen' },
];

export default function App() {
  const [tab, setTab] = useState<Tab>('accueil');
  // séance à lancer directement en arrivant sur l'onglet Entraîner (ex: drill erreurs)
  const [practiceStart, setPracticeStart] = useState<Selection | undefined>();
  const state = useAppState();
  const dueCount = Object.values(state.cards).filter((c) => isDue(c)).length;

  function go(dest: string) {
    if (dest === 'erreurs') {
      setPracticeStart('erreurs');
      setTab('entrainer');
    } else {
      setPracticeStart(undefined);
      setTab(dest as Tab);
    }
  }

  return (
    <>
      <header className="topbar">
        <h1>Examen civique</h1>
        <span className="sub">entraînement · naturalisation</span>
      </header>

      {tab === 'accueil' && <Dashboard go={go} />}
      {tab === 'reviser' && <Practice key="reviser" initial="revision" />}
      {tab === 'entrainer' && (
        <Practice key={'entrainer-' + (practiceStart ?? 'menu')} initial={practiceStart} />
      )}
      {tab === 'examen' && <Exam />}

      <nav className="tabbar">
        {TABS.map((t) => (
          <button
            key={t.id}
            className={tab === t.id ? 'active' : ''}
            onClick={() => {
              setPracticeStart(undefined);
              setTab(t.id);
            }}
          >
            <span className="ico">{t.ico}</span>
            <span>
              {t.label}
              {t.id === 'reviser' && dueCount > 0 && <span className="pill-count">{dueCount}</span>}
            </span>
          </button>
        ))}
      </nav>
    </>
  );
}
