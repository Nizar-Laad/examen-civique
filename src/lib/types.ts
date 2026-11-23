export type ThemeKey =
  | 'principes'
  | 'institutions'
  | 'droits_devoirs'
  | 'histoire_culture'
  | 'vivre_societe';

export type Kind = 'connaissance' | 'situation';

/**
 * Mention de l'examen (le « mode de jeu ») : chaque mention a sa liste
 * officielle de questions de connaissance. Les mises en situation sont
 * partagées entre les mentions.
 */
export type Mention = 'naturalisation' | 'cr' | 'csp';

export type Principle =
  | 'laicite'
  | 'egalite_hommes_femmes'
  | 'respect_de_la_loi'
  | 'liberte_de_conscience'
  | 'service_public_neutre'
  | 'secours_a_personne_en_danger'
  | 'fraternite_solidarite'
  | 'liberte_expression'
  | 'surete_protection';

export interface Question {
  id: string;
  theme: string;
  themeKey: ThemeKey;
  subTheme: string;
  mention: Mention;
  kind: Kind;
  prompt: string;
  options: string[];
  correctIndex: number;
  principle?: Principle;
  explanation: { fr: string; [lang: string]: string };
  source: { type: string; label: string; url?: string; license?: string };
  review?: boolean;
}

export type SessionMode = 'practice' | 'exam' | 'review';

/** langue d'affichage des explications (la question reste en français, comme l'examen) */
export type ExplanationLang =
  | 'fr'
  | 'ar'
  | 'en'
  | 'tr'
  | 'es'
  | 'pt'
  | 'ru'
  | 'ta'
  | 'zh'
  | 'fa';

export interface AttemptLog {
  qid: string;
  correct: boolean;
  /** user tapped "sûr" (true) or "pas sûr" (false); undefined in exam mode */
  confident?: boolean;
  ms: number;
  at: number;
  mode: SessionMode;
}

export interface ExamAnswer {
  qid: string;
  chosenIndex: number | null;
  correct: boolean;
  ms: number;
}

export interface MockResult {
  at: number;
  score: number;
  total: number;
  durationMs: number;
  timedOut: boolean;
  answers: ExamAnswer[];
  /** absent sur les anciens enregistrements → 'naturalisation' */
  mention?: Mention;
}
