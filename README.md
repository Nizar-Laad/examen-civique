# Examen Civique — entraînement

Application d'entraînement à l'examen civique français (mention **naturalisation**) : PWA
mobile-first, hors-ligne, sans compte ni serveur. Objectif unique : **maximiser la probabilité
de réussir la prochaine vraie tentative** (40 questions / 45 min / réussite à 32).

> Application non officielle. Les intitulés des questions de connaissance proviennent de la
> liste publique du Ministère de l'Intérieur (arrêté du 10 octobre 2025, annexe I, Licence
> Ouverte / Etalab 2.0). Les options, réponses et explications sont rédigées en interne à
> partir de sources officielles. Les mises en situation sont du contenu d'entraînement,
> jamais présenté comme officiel. Le niveau de langue (B2) exigé pour la naturalisation
> n'est pas couvert ici.

## Fonctionnalités

- **Examen blanc** : 40 questions tirées selon les quotas par thème (28 connaissances
  + 12 mises en situation), chrono réel de 45 minutes, seuil 32/40, revue complète des erreurs.
- **Révision espacée (FSRS)** : chaque question de connaissance est une carte planifiée par
  [ts-fsrs](https://github.com/open-spaced-repetition/ts-fsrs) ; file « À réviser aujourd'hui ».
- **Calibration de confiance** : à chaque réponse, « sûr / pas sûr ». Une bonne réponse devinée
  (correct + pas sûr) est notée `Hard` et revient vite — deviner n'est pas savoir.
- **Séances ciblées** : les questions sont choisies par `(1 − précision) × poids_examen` par
  sous-thème — on travaille là où on gagne le plus de points réels.
- **Entraîneur de situations** : chaque scénario est tagué avec le principe testé (laïcité,
  égalité femmes-hommes, secours à personne en danger…) et l'explication détaille pourquoi
  chaque mauvaise option viole le principe — la compétence se généralise à des cas inédits.
- **Score de préparation** : maîtrise pondérée par les quotas, pénalités de couverture inégale
  et de lenteur sous chrono. Vert seulement si ≥ 90 % **et** 3 examens blancs complets ≥ 36/40.
- **Explications bilingues** : la question reste en français (comme l'examen), l'explication
  s'affiche en arabe (RTL) ou en anglais, avec le texte français en dessous. Traductions dans
  `content/translations/*.i18n.json`, fusionnées au build.
- **Journal d'erreurs** : questions dont la dernière réponse est fausse (ou ratées ≥2 fois),
  triées par taux d'erreur, avec drill « Rejouer mes erreurs ».
- **PWA installable et hors-ligne** : contenu embarqué dans le bundle, service worker,
  progression en localStorage.

Les fonctionnalités destinées au futur tier payant (bilingue, journal d'erreurs) sont
marquées « Premium » dans l'UI mais débloquées pour tous pendant la phase de validation.
Le point de branchement du paywall est unique : [src/lib/entitlements.ts](src/lib/entitlements.ts).

## Démarrer

```bash
npm install
npm run dev        # serveur de développement
npm run build      # valide le contenu, le regénère, typecheck, build + PWA
```

## Contenu

```
content/
  questions-officielles.seed.json   # 243 intitulés officiels (source de vérité des prompts)
  CONTENT_GUIDE.md                  # schéma + règles d'authoring
  connaissance/*.json               # questions authorées (options, réponse, explication)
  situations/situations.json        # 36 mises en situation, taguées par principe
scripts/
  validate-content.mjs              # validateur (CI) : schéma, taxonomie, fidélité au seed
  build-content.mjs                 # fusion → src/generated/questions.json
```

Le validateur échoue si : options ≠ 4, `correctIndex` invalide, sous-thème hors taxonomie,
prompt modifié par rapport au seed officiel, situation sans principe, id dupliqué, ou
question du seed non couverte. Faire grandir la banque = une PR de données, pas de code.

- `npm run content:validate` — valider la banque
- `npm run content:build` — regénérer le JSON embarqué

## Modèle d'examen (données, pas code)

Tout est encodé dans [src/lib/examModel.ts](src/lib/examModel.ts) : quotas de tirage par thème
(⚠ à confirmer contre le référentiel ministériel — actuellement au prorata de la banque
officielle), seuils du score de préparation, rythme cible (67,5 s/question). Le champ
`mention` permet d'ajouter les niveaux CR / CSP plus tard.

## Points connus / v2

- Quotas par thème « à confirmer » contre le référentiel officiel avant publication.
- Tout le contenu authoré mérite une relecture humaine avant mise en production (le champ
  `review` du schéma permet de flaguer les questions douteuses).
- v2 prévu : explications bilingues (ar/en), journal d'erreurs, drills « le plus dur pour moi »,
  paliers CR/CSP, aménagements d'accessibilité (temps étendu, gros caractères).
