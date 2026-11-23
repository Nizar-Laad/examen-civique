import type { Mention, ThemeKey } from './types';

/**
 * Modèle de l'examen réel (mention naturalisation).
 * Tout le simulateur et le score de préparation dérivent de ces données.
 */
export const EXAM = {
  totalQuestions: 40,
  durationMs: 45 * 60 * 1000,
  passMark: 32,
  connaissanceCount: 28,
  situationCount: 12,
  /** seuil "vert" du score de préparation */
  greenThreshold: 0.9,
  amberThreshold: 0.8,
  /** nombre d'examens blancs complets requis pour valider le vert */
  mocksRequiredForGreen: 3,
} as const;

export const THEME_LABELS: Record<ThemeKey, string> = {
  principes: 'Principes et valeurs de la République',
  institutions: 'Système institutionnel et politique',
  droits_devoirs: 'Droits et devoirs',
  histoire_culture: 'Histoire, géographie et culture',
  vivre_societe: 'Vivre dans la société française',
};

export const THEME_KEYS = Object.keys(THEME_LABELS) as ThemeKey[];

export const MENTION_LABELS: Record<Mention, string> = {
  naturalisation: 'Naturalisation',
  cr: 'Carte de résident',
  csp: 'Carte de séjour pluriannuelle',
};

export const MENTION_SHORT: Record<Mention, string> = {
  naturalisation: 'Naturalisation',
  cr: 'Résident (CR)',
  csp: 'Séjour (CSP)',
};

export const MENTIONS = Object.keys(MENTION_LABELS) as Mention[];

/**
 * Quotas de tirage des 28 questions de connaissance par thème, par mention.
 * ⚠ À CONFIRMER contre le référentiel ministériel avant publication —
 * dérivés au prorata de chaque banque officielle
 * (naturalisation 35/53/36/76/43 sur 243 · CR 40/50/38/49/32 sur 209 ·
 * CSP 37/46/30/47/31 sur 191).
 */
export const CONNAISSANCE_QUOTAS_BY_MENTION: Record<Mention, Record<ThemeKey, number>> = {
  naturalisation: {
    principes: 4,
    institutions: 6,
    droits_devoirs: 4,
    histoire_culture: 9,
    vivre_societe: 5,
  },
  cr: {
    principes: 5,
    institutions: 7,
    droits_devoirs: 5,
    histoire_culture: 7,
    vivre_societe: 4,
  },
  csp: {
    principes: 5,
    institutions: 7,
    droits_devoirs: 4,
    histoire_culture: 7,
    vivre_societe: 5,
  },
};

/**
 * Les 12 mises en situation sont tirées de la banque d'entraînement avec
 * une diversité de principes (max MAX_PER_PRINCIPLE par principe), les
 * quotas thématiques officiels des situations n'étant pas publics.
 */
export const SITUATION_DRAW = {
  count: EXAM.situationCount,
  maxPerPrinciple: 2,
} as const;

export const PRINCIPLE_LABELS: Record<string, string> = {
  laicite: 'Laïcité',
  egalite_hommes_femmes: 'Égalité femmes-hommes',
  respect_de_la_loi: 'Respect de la loi',
  liberte_de_conscience: 'Liberté de conscience',
  service_public_neutre: 'Neutralité du service public',
  secours_a_personne_en_danger: 'Secours à personne en danger',
  fraternite_solidarite: 'Fraternité et solidarité',
  liberte_expression: "Liberté d'expression",
  surete_protection: 'Sûreté et protection',
};

export const SUBTHEME_LABELS: Record<string, string> = {
  devise_symboles: 'Devise et symboles',
  laicite: 'Laïcité',
  egalite: 'Égalité',
  libertes: 'Libertés',
  fiscalite_solidarite: 'Fiscalité et solidarité',
  president_executif: 'Président et exécutif',
  parlement_lois: 'Parlement et lois',
  justice: 'Justice',
  collectivites: 'Collectivités',
  ue: 'Union européenne',
  democratie_elections: 'Démocratie et élections',
  droits_fondamentaux: 'Droits fondamentaux',
  devoirs: 'Devoirs',
  nationalite: 'Nationalité',
  vote_citoyennete: 'Vote et citoyenneté',
  reperes_historiques: 'Repères historiques',
  personnages: 'Personnages',
  geographie: 'Géographie',
  culture_patrimoine: 'Culture et patrimoine',
  travail_emploi: 'Travail et emploi',
  sante_protection_sociale: 'Santé et protection sociale',
  education: 'Éducation',
  vie_quotidienne_demarches: 'Vie quotidienne et démarches',
};

/** rythme cible : 45 min / 40 questions = 67,5 s par question */
export const TARGET_MS_PER_QUESTION = EXAM.durationMs / EXAM.totalQuestions;
