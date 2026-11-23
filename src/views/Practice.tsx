import { useMemo } from 'react';
import type { Question } from '../lib/types';
import { MENTION_LABELS, THEME_KEYS, THEME_LABELS } from '../lib/examModel';
import { BANKS, situations } from '../lib/content';
import { useAppState } from '../lib/store';
import { mistakeJournal } from '../lib/stats';
import { buildDailyQueue, dueQuestions, themeQueue } from '../sessionQueues';
import { useUiPrefs, dailyGoal } from '../uiPrefs';

interface Props {
  onStartSession: (queue: Question[]) => void;
}

/** Onglet S'entraîner : point d'entrée secondaire vers toutes les séances (mention active). */
export default function Practice({ onStartSession }: Props) {
  const state = useAppState();
  const prefs = useUiPrefs();
  const mention = state.settings.mention;
  const bank = BANKS[mention];
  const due = useMemo(() => dueQuestions(mention), [state.cards, mention]);
  const mistakes = useMemo(
    () => mistakeJournal(state.attempts, mention),
    [state.attempts, mention],
  );

  return (
    <div className="page page-pad" style={{ paddingTop: 56 }}>
      <h1 className="prog-title">S'entraîner</h1>
      <p className="prog-sub">
        Mode : <strong>{MENTION_LABELS[mention]}</strong> — changez de mode depuis l'accueil. La
        séance du jour reste le plus efficace.
      </p>

      <button
        className="menu-item"
        onClick={() => onStartSession(buildDailyQueue(mention, dailyGoal(prefs.examHorizon)))}
      >
        <span className="t">Séance du jour</span>
        <span className="s">{dailyGoal(prefs.examHorizon)} questions ciblées</span>
      </button>
      <button
        className="menu-item"
        onClick={() => due.length && onStartSession(due.slice(0, 20))}
      >
        <span className="t">À réviser aujourd'hui</span>
        {due.length > 0 ? <span className="pill-count">{due.length}</span> : <span className="s">rien en attente</span>}
      </button>
      <button
        className="menu-item"
        onClick={() => mistakes.length && onStartSession(mistakes.slice(0, 12).map((m) => m.question))}
      >
        <span className="t">Mes erreurs</span>
        {mistakes.length > 0 ? <span className="pill-count">{mistakes.length}</span> : <span className="s">aucune</span>}
      </button>

      <div className="menu-h">Par thème</div>
      {THEME_KEYS.map((t) => (
        <button key={t} className="menu-item" onClick={() => onStartSession(themeQueue(mention, t))}>
          <span className="t">{THEME_LABELS[t]}</span>
          <span className="s">{bank.byTheme[t].length} q</span>
        </button>
      ))}
      <button className="menu-item" onClick={() => onStartSession(themeQueue(mention, 'situations'))}>
        <span className="t">Mises en situation</span>
        <span className="s">{situations.length} q</span>
      </button>
    </div>
  );
}
