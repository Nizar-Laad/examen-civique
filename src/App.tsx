import { useState } from 'react';
import type { Question } from './lib/types';
import { useAppState } from './lib/store';
import { mistakeJournal } from './lib/stats';
import { useUiPrefs, dailyGoal } from './uiPrefs';
import { buildDailyQueue } from './sessionQueues';
import Onboarding from './views/Onboarding';
import Home from './views/Home';
import Practice from './views/Practice';
import Progression from './views/Progression';
import Exam from './views/Exam';
import SessionPlayer from './components/SessionPlayer';

type Tab = 'home' | 'entrainer' | 'examen' | 'progress';

const TABS: { id: Tab; label: string }[] = [
  { id: 'home', label: 'Accueil' },
  { id: 'entrainer', label: "S'entraîner" },
  { id: 'examen', label: 'Examen' },
  { id: 'progress', label: 'Progression' },
];

export default function App() {
  const [tab, setTab] = useState<Tab>('home');
  const [session, setSession] = useState<Question[] | null>(null);
  const prefs = useUiPrefs();
  const state = useAppState();

  if (!prefs.onboarded) {
    return <Onboarding onDone={() => setTab('home')} />;
  }

  function startSession(queue: Question[]) {
    if (queue.length === 0) return;
    setSession(queue);
  }

  function startErrors() {
    const mistakes = mistakeJournal(state.attempts, state.settings.mention)
      .slice(0, 12)
      .map((m) => m.question);
    if (mistakes.length > 0) setSession(mistakes);
    else setTab('entrainer');
  }

  // séance en cours → plein écran, nav cachée, la croix est la sortie
  if (session) {
    return (
      <SessionPlayer
        queue={session}
        onExit={() => {
          setSession(null);
          setTab('home');
        }}
        onRestart={() => {
          // relance une séance reciblée sur l'état à jour
          setSession(buildDailyQueue(state.settings.mention, dailyGoal(prefs.examHorizon)));
        }}
      />
    );
  }

  // examen → plein écran aussi (intro, épreuve, résultat gèrent leur propre sortie)
  if (tab === 'examen') {
    return (
      <Exam
        onClose={() => setTab('home')}
        onReplay={(qs) => {
          setTab('home');
          setSession(qs);
        }}
      />
    );
  }

  return (
    <>
      {tab === 'home' && (
        <Home
          onStartSession={startSession}
          onOpenExam={() => setTab('examen')}
          onOpenErrors={startErrors}
          onOpenProgress={() => setTab('progress')}
        />
      )}
      {tab === 'entrainer' && <Practice onStartSession={startSession} />}
      {tab === 'progress' && <Progression />}

      <nav className="nav">
        {TABS.map((t) => (
          <button
            key={t.id}
            className={`nav-item ${tab === t.id ? 'active' : ''}`}
            onClick={() => setTab(t.id)}
          >
            <span className="nav-dot" />
            <span>{t.label}</span>
          </button>
        ))}
      </nav>
    </>
  );
}
