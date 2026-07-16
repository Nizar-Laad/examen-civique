# Guide d'authoring du contenu

## Contexte
Le fichier `questions-officielles.seed.json` contient les 243 intitulés officiels de questions
de connaissance (arrêté du 10 octobre 2025, annexe I, Licence Ouverte / Etalab 2.0).
**Seuls les intitulés (prompts) sont officiels.** Les options, la bonne réponse et les
explications ne sont PAS publiées par l'État : elles sont rédigées ici à partir de sources
officielles (Livret du citoyen, Constitution, Code civil, service-public.fr, vie-publique.fr).

## Schéma d'une question authorée (connaissance)
```json
{
  "id": "<id du seed, inchangé>",
  "theme": "<theme du seed, inchangé>",
  "themeKey": "<themeKey du seed, inchangé>",
  "subTheme": "<un subTheme de la taxonomie ci-dessous>",
  "mention": "naturalisation",
  "kind": "connaissance",
  "prompt": "<prompt du seed, inchangé>",
  "options": ["<A>", "<B>", "<C>", "<D>"],
  "correctIndex": 0,
  "explanation": { "fr": "<2-3 phrases : pourquoi la bonne réponse est correcte, avec le fait clé à retenir>" },
  "source": { "type": "officiel", "label": "Ministère de l'Intérieur — arrêté du 10 octobre 2025, annexe I", "url": "https://www.immigration.interieur.gouv.fr/documentation/guides-textes-et-brochures/questions-de-connaissance-pour-lexamen-civique-nationalite-francaise.html", "license": "Etalab-2.0" },
  "review": false
}
```

## Règles d'authoring
1. **Exactitude d'abord.** La bonne réponse doit être un fait vérifiable (Constitution, Code civil,
   Livret du citoyen, service-public.fr). Si tu n'es pas certain à ~100% de la réponse officielle,
   mets `"review": true` — la question sera revue humainement avant publication.
2. **4 options, exactement une correcte.** Les distracteurs doivent être plausibles (même
   catégorie : autres dates proches, autres institutions, autres personnages de la même époque),
   jamais absurdes, jamais deux réponses défendables.
3. **Varier la position** de la bonne réponse (`correctIndex` réparti sur 0-3, pas toujours 0).
4. **Explication pédagogique** : elle enseigne le fait, ne se contente pas de répéter l'option.
   Mentionner le repère mnémotechnique quand il existe (date, article, symbole).
5. **Français niveau B1-B2** : phrases courtes, vocabulaire de l'examen, pas de jargon juridique
   non expliqué.
6. **Ne jamais modifier** `id`, `prompt`, `theme`, `themeKey` du seed.

## Taxonomie des sous-thèmes (obligatoire)
- `principes` : `devise_symboles`, `laicite`, `egalite`, `libertes`, `fiscalite_solidarite`
- `institutions` : `president_executif`, `parlement_lois`, `justice`, `collectivites`, `ue`, `democratie_elections`
- `droits_devoirs` : `droits_fondamentaux`, `devoirs`, `nationalite`, `vote_citoyennete`
- `histoire_culture` : `reperes_historiques`, `personnages`, `geographie`, `culture_patrimoine`
- `vivre_societe` : `travail_emploi`, `sante_protection_sociale`, `education`, `vie_quotidienne_demarches`

## Questions de mise en situation (banque séparée, `content/situations/`)
Rédigées en interne, jamais présentées comme officielles.
```json
{
  "id": "situation-<nnn>-<slug>",
  "theme": "<un des 5 thèmes>",
  "themeKey": "<themeKey>",
  "subTheme": "<de la taxonomie>",
  "mention": "naturalisation",
  "kind": "situation",
  "prompt": "<situation concrète de la vie quotidienne, 2-4 phrases, puis la question>",
  "options": ["...", "...", "...", "..."],
  "correctIndex": 0,
  "principle": "<un principe: laicite | egalite_hommes_femmes | respect_de_la_loi | liberte_de_conscience | service_public_neutre | secours_a_personne_en_danger | fraternite_solidarite | liberte_expression | surete_protection>",
  "explanation": { "fr": "<Le principe testé, pourquoi la bonne réponse le respecte, et pourquoi CHAQUE mauvaise option le viole — c'est ce qui généralise à des situations inédites.>" },
  "source": { "type": "entrainement", "label": "Contenu d'entraînement — non officiel" },
  "review": false
}
```
