# Examen Civique — App Spec

## The one metric
**Maximize P(pass on next real attempt).** Everything below is judged against that, not
"questions answered" or "time in app." The exam is 40 Q / 45 min, pass at 32/40 (80%).
People rarely fail on hard facts — they fail on (a) the 12 non-public *situation* questions,
(b) careless errors under the clock, (c) uneven coverage they never diagnosed. Attack those three.

---

## Exam model (mirror it exactly)
The app's simulator and its readiness math both derive from the real structure, so encode it as data:

- **40 questions, 45 minutes**, QCM, one correct answer of four, in French.
- **28 connaissance + 12 mise en situation.** Connaissance questions are public (ministry list);
  situation questions are **not** — hand-authored, labeled `kind: "situation"`, never claimed as official.
- **5 themes with sub-quotas.** Store the real per-sub-theme question counts as `weights`, e.g.
  `institutions.ue = 1`, `histoire.reperes = 3`. The simulator draws to match these quotas;
  the readiness score weights by them. (Confirm exact counts against the ministry référentiel before shipping.)
- **Mention = naturalisation** (hardest tier). Keep `mention` as a field so CR/CSP tiers can be added later.
- Retakes are unlimited and the certificate never expires → the product goal is *pass once*, not *drill forever*.

---

## Learning model (this is the differentiator)

### 1. Spaced repetition on connaissance
Every public knowledge question is a card scheduled with **FSRS** (or SM-2 as a simpler v1).
Retention, not raw reps, is what survives to exam day. Cards the user gets wrong or answers
slowly resurface sooner.

### 2. Situation trainer that teaches the principle, not the answer
Since situation questions can't be memorized, each one is tagged with the **underlying principle**
it tests (`laïcité`, `égalité hommes-femmes`, `respect de la loi`, `liberté de conscience`,
`service public neutre`, `secours à personne en danger`…). After answering, the app shows the
principle and *why* the wrong options violate it. Practice generalizes to unseen situations.
This is the single biggest edge over memorize-the-list competitors.

### 3. Weak-spot targeting, quota-weighted
Track rolling accuracy **per sub-theme**. Practice sessions bias toward sub-themes where
`(1 − accuracy) × exam_weight` is highest — i.e. where fixing you buys the most real points.
Don't let someone grind history they've mastered while institutions bleeds points.

### 4. Confidence calibration
On each answer the user taps sure / unsure. "Guessed right" still enters the review queue —
a lucky correct answer isn't knowledge. Surfaces the difference between *knowing* and *hoping*.

### 5. Timed-pressure conditioning
Real failure mode is the clock. The simulator runs the true 45-min countdown, tracks
**time-per-question**, and flags when accuracy drops under time pressure vs. untimed practice.

---

## Readiness predictor ("green light to book")
A visible, honest gate so they don't waste a real attempt. Roughly:

```
predicted = Σ_subtheme (accuracy_subtheme × exam_weight) / 40      # quota-weighted mastery
penalty   = variance_penalty (uneven coverage) + pace_penalty (slow under timer)
readiness = clamp(predicted − penalty)
```

- **Red** (< 80% projected): keep practicing, shows the 2–3 sub-themes dragging you down.
- **Amber** (80–88%): pass likely but thin — one bad theme could sink it.
- **Green** (≥ ~90% on ≥3 full timed mocks): book the exam.

Require it to hold across **multiple full mocks**, not one lucky run, before turning green.
Under-promise: better to say "not yet" than send someone in at a coin-flip.

---

## Feature set

### MVP (ship this)
- Full public connaissance bank as typed content, by theme + sub-theme.
- Situation bank (hand-authored, principle-tagged).
- **Examen blanc**: 40 Q drawn to real quotas, 45-min timer, 32/40 gate, full miss-review.
- **Révision par thème** with instant feedback + explanation.
- FSRS/SM-2 review queue ("À réviser aujourd'hui").
- Quota-weighted readiness dashboard.
- Local persistence, mobile-first PWA (installable, offline).

### v2 (real leverage, not filler)
- **Bilingual explanations.** Question stays in French (exam is French), but the *explanation*
  can render in Arabic / English / etc. Most candidates are non-native — understanding *why*
  in your own language is a massive comprehension unlock. This alone can separate the product.
- Mistake journal + "hardest for me" custom drills.
- Streaks/goals tuned to *readiness*, not vanity engagement (goal = go green, then stop).
- CR / CSP mention tiers.
- Accessibility aménagements (larger type, extended-time practice mode) mirroring the real
  exam's handicap accommodations.

### Non-goals
- Not a French-language course. **B2 is a separate hard requirement for naturalisation** — link
  out, note it clearly, don't fake it.
- No fake "official partner" claims. Label everything as entraînement.
- No dark-pattern engagement loops. Success = user passes and leaves.

---

## Content & integrity
- `Question`: `id, theme, subTheme, mention, kind: 'connaissance'|'situation', prompt,
  options[], correctIndex, principle?, explanation{fr, ...}, source?`
- Connaissance content sourced from **formation-civique.interieur.gouv.fr** (public list) — transcribe faithfully, cite `source`.
- Situation content authored in-house, principle-tagged, `source: "entraînement"`.
- Keep content in versioned JSON so growing the bank is a data PR, not a code change.
- A tiny validator in CI: every question has 4 options, one correct index, a theme+subTheme that
  exists in the quota table, and (for situations) a principle tag.

---

## Build order
1. Content schema + quota table + validator.
2. Question renderer + theme practice (fastest path to something usable).
3. Simulator with real quotas + timer + review.
4. FSRS scheduler + review queue.
5. Readiness dashboard.
6. v2: bilingual explanations first — highest impact for the actual audience.
