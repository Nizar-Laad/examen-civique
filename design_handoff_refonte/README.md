# Handoff: Refonte UI — Examen Civique (PWA d'entraînement)

## Overview
Redesign of the existing `examen-civique` React + Vite PWA (mobile-first, offline, no account).
The engine stays untouched: FSRS scheduling (`src/lib/scheduler.ts`), confidence calibration,
weighted readiness score (`src/lib/readiness.ts`), quota-based drawing (`src/lib/draw.ts`),
exam model (`src/lib/examModel.ts`).

**What changes is only the presentation layer**: `src/index.css`, `src/App.tsx`,
`src/views/*`, `src/components/*`. Goal — the app stops exposing its mechanics and instead
surfaces *the next decision*: one primary action on Home ("your session of the day"), everything
else consultable but never imposed.

Added, new: a 2-screen first-run flow (language + exam date), a light streak/daily-goal strip,
an exam-date countdown, and a bilingual explanation panel (FR + user language, RTL-aware).

## About the Design Files
The two files in this bundle are **design references written in HTML** (Design Components —
a single `.dc.html` per design, self-contained, opens in any browser). They are prototypes
showing intended look and behaviour. **They are not production code to copy.**

The task is to **recreate these designs inside the existing codebase** — React 19 + TypeScript
+ Vite, plain CSS in `src/index.css`, no UI library — using its established patterns
(`.card`, `.btn`, `.badge`, `useAppState()` store, view components per tab). Keep the existing
class-based CSS approach; the inline styles in the prototypes are an artifact of the prototyping
format, not a recommendation.

- `Refonte.dc.html` — the new design. Four options, ids `1a` / `1b` / `1c` / `1d`.
- `Etat actuel.dc.html` — a faithful recreation of the CURRENT app (4 screens), for before/after
  comparison. Nothing to implement here; it documents the starting point.

## Fidelity
**High-fidelity.** Final colors, typography, spacing, radii and interaction states are all
specified. Recreate pixel-perfectly. Exact values are in *Design Tokens* below; when in doubt,
read the inline `style="…"` in `Refonte.dc.html` — it is the source of truth.

`1a` is the implementable direction and is interactive end-to-end. `1b`, `1c`, `1d` are
alternates/complements:
- `1b` — "verdict-first" Home (no numbers above the fold) — **still to be chosen or rejected**.
- `1c` — "exam sheet" Home (40 squares, dark theme) — alternate, not chosen.
- `1d` — the `1a` Home rendered in Arabic RTL — implement as the RTL treatment, not as a separate screen.

Ask the designer which Home wins before building `1b`/`1c`.

---

## Screens / Views

Device canvas for every screen: **390 × 812 px** (iPhone logical width), status bar 44px tall,
bottom nav 75px tall (`padding: 9px 12px 26px`, the 26px being the home-indicator inset).
Content scrolls under a translucent nav; scroll containers need `padding-bottom: 96px`.

### 1. Onboarding — screen 1 of 2: language
- **Purpose**: pick the language the *explanations* will be shown in. Questions always stay French.
- **Layout**: full-bleed `#14285f` panel, `padding: 88px 28px 32px`, `display:flex; flex-direction:column`.
- **Components**:
  - Tricolor rule: 52 × 4px, `border-radius:2px`, three equal flex children `#1d3a8a` / `#ffffff` / `#c8102e`. `margin-bottom:28px`.
  - Title "Choisissez votre langue" — Instrument Serif 400, 40px, line-height 1.05, letter-spacing −0.01em, `#fff`.
  - Body "Les questions restent en français, comme à l'examen. Les explications s'affichent dans votre langue." — Public Sans 400, 14px/1.55, `rgba(255,255,255,.62)`, `margin:12px 0 26px`.
  - Language grid: `display:grid; grid-template-columns:1fr 1fr; gap:10px`. 6 cells: Français, العربية, English, Türkçe, Português, Русский. Each cell: `padding:14px`, `border-radius:15px`, column flex, `gap:2px`, left-aligned. Native name Public Sans 600 16px; latin name Public Sans 400 12px at `opacity:.55`.
    - unselected: `border:1.5px solid rgba(255,255,255,.2); background:rgba(255,255,255,.05)`
    - selected: `border:1.5px solid #fff; background:rgba(255,255,255,.16)`
  - Spacer `flex:1`, then CTA "Continuer": full width, `padding:17px`, `border-radius:16px`, `background:#fff`, `color:#14285f`, Public Sans 700 16px.
- The real app must map these to the existing `ExplanationLang` union in `src/lib/types.ts`
  (`fr|ar|en|tr|es|pt|ru|ta|zh|fa`) and call `setExplanationLang()`. Show 6 in the grid,
  with a "Autre langue" link revealing the remaining ones.

### 2. Onboarding — screen 2 of 2: exam date
- Same navy panel and typography. Title "Quand passez-vous l'examen ?", body "Ça nous sert à calculer votre objectif quotidien. Vous pourrez le changer."
- Three stacked full-width choices (`gap:10px`, `padding:15px 16px`, `border-radius:15px`, same selected/unselected borders as above):
  - "Dans moins d'un mois" — sub "objectif : 20 questions/jour"
  - "Dans 1 à 3 mois" — sub "objectif : 12 questions/jour" *(default selected)*
  - "Dans plus de 3 mois" — sub "objectif : 6 questions/jour"
  - Label Public Sans 600 16px; sub Public Sans 400 13px `opacity:.6`.
- CTA "C'est parti" (white, as above) + text button "Je ne sais pas encore" — `padding:12px`, no border/background, `rgba(255,255,255,.5)`, Public Sans 500 13px. Both go to Home.
- Persist `examDate` (or the bucket) in the existing localStorage settings; drives the countdown chip and the daily-goal size.

### 3. Home (`1a`) — the main screen
Scroll container: `position:absolute; inset:0; overflow-y:auto; padding:44px 0 96px`.

**a) Navy header** — `background:#14285f; color:#fff; padding:22px 22px 26px; border-radius:0 0 28px 28px`.
- Row: flag chip (22 × 14px, `border-radius:2px`, 3 flex bands `#1d3a8a`/`#fff`/`#c8102e`) + "Examen civique" (Public Sans 600 13px, letter-spacing .02em). Right: countdown pill "Examen dans 24 j" — `border:1px solid rgba(255,255,255,.22); background:rgba(255,255,255,.08); padding:6px 11px; border-radius:99px`, Public Sans 600 11.5px. Tapping it opens Progression.
- Readiness dial, `margin-top:22px`, row `display:flex; align-items:flex-end; gap:16px`:
  - Ring: 104 × 104px. Outer div `border-radius:50%` with
    `background: conic-gradient(<levelColor> 0turn <score>turn, rgba(255,255,255,.14) <score>turn 1turn)`.
    Inner div `inset:9px; border-radius:50%; background:#14285f; display:grid; place-items:center`.
    Value: Instrument Serif 400 34px (the `%` sign at 18px). Caption "PRÉPARATION": Public Sans 600 8.5px, letter-spacing .09em, `rgba(255,255,255,.5)`, `margin-top:3px`.
    Level color follows the existing thresholds: `#c8102e` red < 80, `#b45309` amber 80–90, `#1a7f37` green ≥ 90.
  - Verdict block, `padding-bottom:6px`: headline Instrument Serif 400 26px/1.12 ("Presque prêt." / "Pas encore prêt." / "Prêt à réserver.") + one plain-language sentence Public Sans 400 13px/1.45 `rgba(255,255,255,.62)`, e.g. "Vous passeriez probablement, mais c'est fragile. Encore 2 examens blancs réussis."
  - **All four penalty stat tiles from the current Dashboard move to Progression.** Home shows the number and a sentence, nothing else.

**b) Session-of-the-day card** — the only primary action.
`margin-top:-14px` (overlaps the header curve), horizontal padding of the page is 18px.
`background:#fff; border:1px solid #e4e1da; border-radius:22px; padding:18px; box-shadow:0 10px 24px -16px rgba(20,40,95,.35)`.
- Eyebrow row: "VOTRE SÉANCE DU JOUR" Public Sans 700 10.5px, letter-spacing .1em, `#b45309`; right "~9 min" Public Sans 500 12px `#6b6f7a`.
- Title Public Sans 600 19px/1.3, `margin:9px 0 4px` — "12 questions, choisies là où vous perdez des points".
- Composition line Public Sans 400 13px/1.45 `#6b6f7a` — "7 à réviser · 3 repères historiques · 2 mises en situation" (derive from the actual draw).
- CTA "Commencer": full width, `padding:16px`, `border-radius:15px`, `background:#1d3a8a`, `#fff`, Public Sans 700 16px.

**c) Streak strip** — `margin:16px 2px 14px`, `display:flex; align-items:center; gap:7px`.
Label "5 jours d'affilée" Public Sans 600 12px `#6b6f7a`, then 7 squares 20 × 20px, `border-radius:7px`:
done `#1d3a8a`, pending `#e4e1da`. No fire emoji, no counter animation — this is the whole gamification budget.

**d) Two tiles** — `display:grid; grid-template-columns:1fr 1fr; gap:10px`.
Each: `background:#fff; border:1px solid #e4e1da; border-radius:18px; padding:15px 15px 16px`, left-aligned.
Icon square 30 × 30px, `border-radius:9px`, Public Sans 700 13px:
- "Examen blanc" — badge text `45'`, `background:#eef2ff`, `color:#1d3a8a`; sub "40 q · conditions réelles".
- "Mes erreurs" — badge = mistake count (`11`), `background:#fdeeee`, `color:#c8102e`; sub "à rejouer".
Title Public Sans 600 14.5px `margin-top:10px`; sub Public Sans 400 12px/1.35 `#6b6f7a`.

**e) "Ce qui vous coûte le plus de points"** — `background:#fff; border:1px solid #e4e1da; border-radius:20px; padding:16px 16px 8px; margin-top:12px`.
Header Public Sans 600 14.5px + hint "Classé par points perdus à l'examen réel, pas par score." (Public Sans 400 12px `#6b6f7a`, `margin-bottom:12px`).
Then up to 3 tappable rows, each `border-top:1px solid #f0eee9; padding:11px 0`, `display:flex; align-items:center; gap:12px`:
name Public Sans 500 13.5px + cost "≈4 points perdus sur 40" Public Sans 400 11.5px `#6b6f7a`; a 52 × 6px track `background:#f0eee9; border-radius:3px` with a fill (`#c8102e` if accuracy < .6 else `#b45309`); percentage Public Sans 600 12px `#6b6f7a`, right-aligned, width 30px.
Rows come from `readiness.weakest` — reuse `bucketLabel()`. The cost figure = `(1 − accuracy) × quotaWeight × 40`, rounded.

**f) Legal footnote** Public Sans 400 11px/1.5 `#9a9ba2`, centered, `margin:16px 8px 0` — same wording as today, shortened.

### 4. Progression tab
Scroll container `padding:56px 18px 96px`.
- Title "Ma progression" Instrument Serif 400 32px/1.1; sub "Le vert n'arrive qu'à 90 % de préparation *et* 3 examens blancs à 36/40 ou plus." Public Sans 400 13px/1.5 `#6b6f7a`.
- Card "Précision par thème": one row per `THEME_KEYS` + "Mises en situation". Row `padding:8px 0`, `gap:11px`: name Public Sans 400 13px, 76 × 7px track (`background:#f0eee9; border-radius:4px`) with fill colored `#1a7f37` ≥ 80, `#b45309` ≥ 60, else `#c8102e`, percentage Public Sans 600 12px `#6b6f7a` width 32px right-aligned.
- Card "Examens blancs" + sub "Seuil de réussite : 32/40". Rows `border-top:1px solid #f0eee9; padding:9px 0`: date (`12 juillet`, suffix ` · temps écoulé` if `timedOut`) Public Sans 400 13px; score Public Sans 700 14px, `#1a7f37` if `score >= passMark` else `#c8102e`.
- Amber notice card: `background:#fdf1e3; border:1px solid #f3dfc0; border-radius:20px; padding:15px`. Title "4 bonnes réponses « pas sûr(e) »" Public Sans 600 13.5px `#8a4a08`; body "Elles restent dans votre file de révision. Deviner juste n'est pas savoir." Public Sans 400 12.5px/1.5 `#8a4a08` at `opacity:.8`. Count from `luckyGuesses()`. Hide when 0.
- The four penalty tiles (maîtrise pondérée, couverture, pénalité couverture inégale, pénalité lenteur) belong here, below the theme card, styled like the mock-exam rows.

### 5. Practice session (the answering flow)
Column layout, `background:#f5f3ef`, three bands: header / scrolling question / sticky footer.

**Header** `padding:52px 18px 0`, row `gap:12px`:
close button 34 × 34px `border-radius:50%; border:1px solid #e4e1da; background:#fff; color:#6b6f7a`, glyph `×` 18px;
progress track `flex:1; height:7px; border-radius:4px; background:#e4e1da` with fill `background:#1d3a8a; transition:width .35s`;
counter "3 / 12" Public Sans 600 12.5px `#6b6f7a`.

**Question body** `flex:1; overflow-y:auto; padding:20px 18px`.
- Tag pill: Public Sans 700 10px, letter-spacing .09em, `padding:5px 10px`, `border-radius:99px`.
  - connaissance → `background:#eef2ff; color:#1d3a8a`, text = `SUBTHEME_LABELS[subTheme]` uppercased.
  - situation → `background:#fdf1e3; color:#8a4a08`, text = `MISE EN SITUATION · <PRINCIPLE_LABELS[principle]>`.
- Prompt Public Sans 600 21px/1.35, letter-spacing −0.01em, `text-wrap:pretty`, `margin-bottom:18px`.
  (Current app uses 1.08rem — the jump to 21px is deliberate: exam readers are often reading in a second language.)
- Options: `display:flex; flex-direction:column; gap:9px`. Each button:
  `display:flex; gap:11px; align-items:center; width:100%; padding:15px 14px; border-radius:16px; text-align:left; transition:background .15s, border-color .15s`.
  Letter badge: 28 × 28px, `border-radius:9px` (a rounded square, not the current circle), `display:grid; place-items:center`, Public Sans 700 13px.
  Label: `flex:1`, Public Sans 400 15px/1.4, `text-wrap:pretty`. Trailing mark ✓/✗ Public Sans 600 15px, only after reveal.
  States:

  | state | button border / background | letter badge |
  |---|---|---|
  | idle | `1.5px solid #e4e1da` / `#fff` | `#f5f3ef` / `#6b6f7a` |
  | selected (pre-reveal) | `1.5px solid #1d3a8a` / `#eef2ff` | `#1d3a8a` / `#fff` |
  | correct (revealed) | `1.5px solid #1a7f37` / `#e9f7ee` | `#1a7f37` / `#fff` |
  | chosen-wrong (revealed) | `1.5px solid #c8102e` / `#fdeeee` | `#c8102e` / `#fff` |
  | other (revealed) | `1.5px solid #ece9e3` / `#fff`, `opacity:.55` | `#f5f3ef` / `#9a9ba2` |

  Options must keep using `shuffledOptionOrder()`; letters A–D follow display position.
- **Reveal block** (`animation: rise .28s ease-out`, keyframes: opacity 0 → 1, `translateY(10px)` → none), `margin-top:16px`:
  - Verdict row `gap:9px`: verdict Public Sans 700 15px, sub Public Sans 400 12.5px `#6b6f7a`.

    | outcome | verdict text | color | sub |
    |---|---|---|---|
    | correct + sûr | `Correct.` | `#1a7f37` | `Revient dans 6 jours` |
    | correct + devine | `Correct — mais devinée.` | `#b45309` | `Revient dans 2 jours` |
    | incorrect | `Incorrect.` | `#c8102e` | `Revient demain` |

    The sub-copy must come from the real FSRS `due` date, formatted relatively — it is the mechanism that makes the confidence question feel worth answering.
  - Explanation card: `background:#fff; border:1px solid #e4e1da; border-left:3px solid <accent>; border-radius:6px 16px 16px 6px; padding:14px 15px`. Accent `#b45309` for situations, `#1d3a8a` otherwise.
    Eyebrow Public Sans 700 11px, letter-spacing .07em, in the accent color — `PRINCIPE TESTÉ · <principle>` for situations, `POURQUOI` for knowledge questions.
    Translated text first, in the user's language: 15.5px/1.85 Noto Sans Arabic when `ar`/`fa`, with `dir="rtl" lang="ar"`.
    Then a `margin-top:11px; padding-top:10px; border-top:1px dashed #e4e1da` divider and the French text at Public Sans 400 13px/1.6 `#6b6f7a`.
    When language is `fr`, show the French text alone at full contrast (`#16181d`) and drop the divider.

**Footer** `padding:12px 18px 26px; background:#fff; border-top:1px solid #e4e1da`. Three mutually exclusive states:
1. nothing selected — disabled button "Choisissez une réponse", `background:#e4e1da; color:#9a9ba2`, `padding:16px`, `border-radius:15px`, Public Sans 700 16px.
2. selected, not validated — label "Vous en êtes sûr(e) ?" Public Sans 500 12.5px `#6b6f7a`, centered, `margin-bottom:9px`; then two buttons `gap:9px`, each `flex:1; padding:15px; border-radius:15px`, Public Sans 700 15px:
   "Oui, sûr(e)" → `background:#1d3a8a; color:#fff`, no border. "Je devine" → `border:1.5px solid #e4d5b8; background:#fdf7ec; color:#8a4a08`.
   This replaces today's two "Valider — j'en suis sûr(e) / pas sûr(e)" buttons: the wording is now a question the user answers, and "Je devine" is a real, unembarrassing option. Same payload as today: `Hard` grade for correct-but-unsure.
3. revealed — "Question suivante" / "Terminer la séance" on the last one: `background:#16181d; color:#fff`, `padding:16px`, `border-radius:15px`, Public Sans 700 16px.

### 6. Session complete
Full-bleed `#14285f`, `padding:110px 30px 34px`, centered column.
"Séance terminée" Instrument Serif 400 22px `rgba(255,255,255,.7)`; score Instrument Serif 400 92px/1 (`margin:14px 0 6px`); "bonnes réponses" Public Sans 400 14px `rgba(255,255,255,.6)`.
Delta card `background:rgba(255,255,255,.09); border-radius:18px; padding:16px; margin-top:26px`, left-aligned:
"Préparation : 79% **+2 pts**" (the delta in `#9fd3ad`) Public Sans 600 13.5px, then "Les 2 questions ratées reviennent demain. Les 3 devinées reviennent dans 2 jours." Public Sans 400 12.5px/1.5 `rgba(255,255,255,.6)`.
Spacer, then white CTA "Encore 12 questions" (`padding:17px; border-radius:16px`, Public Sans 700 16px) + ghost "Retour à l'accueil" (`padding:13px`, `rgba(255,255,255,.55)`, Public Sans 600 14px).

### 7. Mock exam — intro
`padding:64px 24px 30px`, `background:#f5f3ef`. Close button as in the session.
Title "Examen blanc" Instrument Serif 400 36px/1.08 (`margin:22px 0 10px`); body "Comme le vrai : aucune correction avant la fin, le chrono ne s'arrête pas." Public Sans 400 14px/1.55 `#6b6f7a`.
Facts card `background:#fff; border:1px solid #e4e1da; border-radius:20px; overflow:hidden`; each row `border-top:1px solid #f0eee9; padding:14px 16px; display:flex; align-items:baseline; gap:14px`; big value Instrument Serif 400 22px `#1d3a8a` width 54px, label Public Sans 400 13.5px/1.4:
`40` questions — 28 connaissances, 12 mises en situation · `45` minutes, sans pause · `32` bonnes réponses pour réussir · `0` correction avant la fin. (Read all four from `EXAM`.)
CTA "Lancer le chrono" — `background:#1d3a8a`, `padding:17px`, `border-radius:16px`, Public Sans 700 16px.

### 8. Mock exam — running
`background:#fff` (deliberately not the paper background — the exam is a different mode).
**Header** `padding:50px 18px 12px; border-bottom:1px solid #f0eee9`:
left "Question 14 `/ 40`" Public Sans 600 13px `#6b6f7a`, the `/ 40` in `#c2c0ba`;
right a 7px red dot `#c8102e` + clock Public Sans 700 15px, `font-variant-numeric: tabular-nums`. Turn the clock `#c8102e` under 5 minutes (existing `.timer.low` rule).
Below, a 40-segment tick bar `display:flex; gap:2px`, each `flex:1; height:4px; border-radius:2px`: answered `#1d3a8a`, current `#16181d`, untouched `#e4e1da`. This replaces the single progress bar and doubles as a navigator — tapping a tick jumps to that question.
**Body** same option components as the practice session, but no reveal, no confidence, prompt at 20px.
**Footer** `display:flex; gap:9px; padding:12px 18px 26px; border-top:1px solid #f0eee9`:
back button 56px wide (`border:1px solid #e4e1da; background:#fff`, glyph `←`), then `flex:1` primary `#1d3a8a` labeled "Question suivante", or "Passer sans répondre" while nothing is selected, or "Terminer" on the last question. Keep the existing `bankTime()` per-question timing.

### 9. Mock exam — result
Scroll container over `#f5f3ef`.
Navy hero `padding:96px 26px 30px; text-align:center; border-radius:0 0 28px 28px`:
eyebrow "RÉSULTAT · EXAMEN BLANC" Public Sans 600 11px letter-spacing .12em `rgba(255,255,255,.55)`;
score Instrument Serif 400 86px/1 with `/40` at 34px `rgba(255,255,255,.5)`;
verdict pill `background:#1a7f37` (or `#c8102e` on fail), `padding:6px 14px; border-radius:99px`, Public Sans 700 12.5px — "Réussi — seuil 32/40";
then the green-gate sentence "2e examen blanc réussi sur les 3 nécessaires pour passer au vert." Public Sans 400 13px/1.5 `rgba(255,255,255,.6)`.
Body `padding:18px`: header "Les 6 à revoir" Public Sans 600 15px, then one card per missed question
(`background:#fff; border:1px solid #e4e1da; border-radius:18px; padding:15px`): eyebrow (same tag rules, `#b45309`), prompt Public Sans 500 14.5px/1.4, then the user's answer in `#c8102e` prefixed by a bold `✗` and the right answer in `#1a7f37` prefixed by `✓`, both Public Sans 400 13px/1.4, `gap:8px`. Explanation collapsed behind a tap.
CTAs: "Rejouer ces 6 questions" (`#1d3a8a`, `padding:16px; border-radius:15px`) then "Retour à l'accueil" (`border:1px solid #e4e1da; background:#fff`, `padding:14px`).

### 10. Bottom navigation
Visible on Home and Progression only; hidden during a session and during the exam (the close button is the way out).
`position:fixed; bottom:0; left:0; right:0; background:rgba(255,255,255,.94); backdrop-filter:blur(12px); border-top:1px solid #e4e1da; display:flex; padding:9px 12px 26px`.
Four items — **Accueil · S'entraîner · Examen · Progression** (today's four are Accueil / Réviser / Entraîner / Examen; "Réviser" and "Entraîner" merge, since the Home session card already routes the due queue).
Each: `flex:1`, no border/background, column flex, `gap:6px`, Public Sans 600 11px, `#1d3a8a` active / `#9a9ba2` idle, with a 6 × 6px dot above the label (`background:#1d3a8a` active, `transparent` idle). No emoji glyphs — the current 🏠📆🎯⏱ set goes away. If a numeric badge is needed, reuse the existing `.pill-count` (`background:#c8102e`, `border-radius:99px`, 0.65rem).

### 11. RTL / Arabic (`1d`)
- `dir="rtl"` on the app root when the chosen language is `ar` or `fa`; the status bar and any latin-script fragment get `dir="ltr"`.
- Arabic type: `Noto Sans Arabic`, one step larger and much looser than the latin — 13.5–18px with line-height 1.7–1.85. Never set Arabic in Public Sans.
- Numbers and percentages stay LTR: wrap them in `dir="ltr"` (and keep the Instrument Serif figures).
- **Question prompts and options are never translated.** Where a French string appears inside Arabic UI, label it: "السؤال يبقى بالفرنسية كما في الامتحان" above an LTR French block.
- Mirrored: header row, nav order, the weak-areas rows (bar and percentage move to the left edge). Not mirrored: the tricolor chip, the readiness conic gradient direction.
- Reserve the nav's height at the bottom of every RTL screen (`padding-bottom: 96px`) — this was a real bug in the prototype.

### 12. Alternate Home `1b` — "verdict first" (not yet chosen)
Same paper background, no navy header. "Si vous passiez l'examen aujourd'hui :" Public Sans 400 15px `#6b6f7a`, then the verdict as display type — Instrument Serif 400 54px/1.02 in the level color (`#b45309`), with one word italic ("vous passeriez *de justesse*."). Below, a 5-segment scale (`gap:5px`, each `flex:1; height:8px; border-radius:4px`) filled green/green/amber/empty/empty with the labels "pas prêt · de justesse · confortable" Public Sans 400 11px `#9a9ba2`. Then a "Deux choses à corriger" card whose rows lead with the points lost (`−4` Instrument Serif 20px `#c8102e`, width 34px) rather than a percentage, and a CTA "Corriger ça maintenant · 12 q". Everything numeric moves to Progression.

### 13. Alternate Home `1c` — "exam sheet" (not chosen)
Dark: page `#14181f`, text `#f4f2ee`. "Sur 40 questions, vous en tenez" then `29` Instrument Serif 74px next to "il en faut 32" Instrument Serif 20px `rgba(255,255,255,.45)`. A 10 × 4 grid (`gap:5px`, cells `aspect-ratio:1; border-radius:4px`) of 40 squares: `#1a7f37` acquired, `#b45309` fragile, `rgba(255,255,255,.09)` untouched, the next-up cell outlined `1.5px dashed rgba(255,255,255,.3)` with `outline-offset:-1px`. Legend Public Sans 400 11px. CTA card `background:rgba(255,255,255,.06); border:1px solid rgba(255,255,255,.1); border-radius:20px`, eyebrow "GAGNER 3 CASES AUJOURD'HUI" in `#e8b473`, white CTA `#f4f2ee` with `#14181f` text.

---

## Interactions & Behavior
- **First run**: onboarding shown only when no settings exist. Language tile tap = immediate selection (no confirm); "Continuer" advances; "C'est parti" / "Je ne sais pas encore" both land on Home.
- **Home → session**: "Commencer" builds the day's queue with the existing `drawPractice()` (targeted draw), prepending due FSRS cards. The three weak-area rows start a session scoped to that bucket. Both tiles route to their existing flows.
- **Answering**: tap an option → selected state, footer switches to the confidence question. Tap "Oui, sûr(e)" / "Je devine" → reveal (options lock, `animation: rise .28s ease-out` on the explanation), footer becomes "Question suivante". Options are not re-tappable after reveal.
- **Grading**: unchanged — `logAttempt({correct, confident, ms, mode:'practice'})`; correct + unsure ⇒ FSRS `Hard`.
- **Exam**: 45-min interval timer, unchanged `bankTime()` on every navigation, auto-finish at 0. Tick bar taps jump to a question. No feedback until the end. Same `logMock()` payload.
- **Transitions**: keep them cheap — `transition: background .15s, border-color .15s` on options, `transition: width .35s` on the progress fill, the one `rise` keyframe on the reveal. Screen changes are instant (no slide), which matters on the low-end Android this PWA targets.
- **Hit targets**: every tappable element ≥ 44px tall. Option rows land at ~58px, nav items at ~48px.
- **Responsive**: the design is authored at 390px. Keep the existing `#root { max-width: 640px; margin: 0 auto }`; at ≥ 640px let the two tiles and the weak-areas card sit side by side, and cap the display type (54px → 40px) so it doesn't dominate.
- **Reduced motion**: drop the `rise` animation and the width transition under `prefers-reduced-motion`.

## State Management
No new store needed beyond two settings fields. Existing store: `useAppState()`, `getState()`, `logAttempt()`, `logMock()`, `setExplanationLang()`, `resetAll()` in `src/lib/store.ts`.

New in settings (localStorage, same shape as `settings.explanationLang`):
- `onboarded: boolean` — gates the first-run flow.
- `examDate: string | null` (or `examHorizon: 'lt1m' | '1to3m' | 'gt3m'`) — drives the countdown pill and the daily-goal size (20 / 12 / 6 questions).
- `streak: { lastDayISO: string; days: number }` — increment on the first completed session of a local day; reset when a day is skipped. Derivable from `attempts` if you'd rather not store it.

Local view state (unchanged in spirit, redistributed):
- App shell: `tab: 'home' | 'entrainer' | 'examen' | 'progress'`, `screen` for the modal-ish flows (session / sessDone / examIntro / examRun / examDone).
- Session: `queue: Question[]`, `index`, `selected: number | null`, `revealed: boolean`, `sure: boolean | null`, `score`.
- Exam: `questions`, `index`, `drafts: {chosenIndex, ms}[]`, `remaining`, `result`.

No data fetching — content is bundled (`src/generated/questions.json`).

## Design Tokens

```
/* surfaces */
--paper        #f5f3ef   app background (replaces --bg #f6f7fb)
--card         #ffffff
--line         #e4e1da   card borders (replaces --border #e2e5ee)
--line-soft    #f0eee9   internal row dividers
--line-dim     #ece9e3   dimmed option border after reveal
--ink          #16181d   primary text (replaces --text #1a1d29)
--muted        #6b6f7a   secondary text
--faint        #9a9ba2   tertiary / legal
--faintest     #c2c0ba   "/ 40" style de-emphasis

/* brand — carried over from the existing :root */
--bleu         #1d3a8a
--bleu-fonce   #14285f   navy panels & heroes
--rouge        #c8102e
--vert         #1a7f37
--ambre        #b45309
--ambre-fonce  #8a4a08   amber text on amber ground

/* tints */
--bleu-tint    #eef2ff
--vert-tint    #e9f7ee
--rouge-tint   #fdeeee
--ambre-tint   #fdf1e3
--ambre-tint2  #fdf7ec   "Je devine" button ground
--ambre-line   #f3dfc0
--ambre-line2  #e4d5b8
--gain         #9fd3ad   positive delta on navy
--gold         #e8b473   eyebrow on dark (1c only)

/* dark theme, 1c only */
--dark-bg      #14181f
--dark-fg      #f4f2ee

/* radii */
6 · 7 · 9 (letter badge, small squares) · 14 · 15 (buttons) · 16 (option rows, onboarding CTA)
· 18 (tiles) · 20 · 22 (session card) · 28 (hero bottom corners) · 42 (device) · 99 (pills) · 50%

/* spacing scale (px) */
2 4 5 6 7 9 10 11 12 14 16 18 20 22 26 28 30 34 44 52 56 88 96

/* shadows */
card lift        0 10px 24px -16px rgba(20,40,95,.35)
device (mock only) 0 18px 40px -18px rgba(0,0,0,.5)

/* typography */
UI / body    'Public Sans', system-ui, sans-serif   weights 400 500 600 700
Display      'Instrument Serif', serif              weight 400, roman + italic
Arabic       'Noto Sans Arabic', sans-serif         weights 400 600 700
Mono         not used

Public Sans scale: 10 / 10.5 / 11 / 11.5 / 12 / 12.5 / 13 / 13.5 / 14 / 14.5 / 15 / 15.5 / 16 / 19 / 20 / 21
Instrument Serif scale: 20 / 22 / 26 / 32 / 34 / 36 / 40 / 54 / 74 / 86 / 92
Letter-spacing: −.01em on display and on the 21px prompt; .07em / .09em / .1em / .12em on eyebrows
Line-height: 1 for figures, 1.02–1.12 display, 1.3–1.55 UI, 1.7–1.85 Arabic
Numerals: font-variant-numeric: tabular-nums on the exam clock and all scores
text-wrap: pretty on prompts and option labels
```

Fonts load from Google Fonts in the prototype. **For the PWA, self-host them** (`Public Sans`, `Instrument Serif`, `Noto Sans Arabic`) and subset — the app must work offline, and Noto Sans Arabic is only needed when an RTL language is picked, so load it lazily.

## Assets
None. No icon set, no imagery, no illustration.
- The tricolor chip is three flex divs (`#1d3a8a` / `#ffffff` / `#c8102e`) — not an SVG, not a flag emoji.
- The readiness ring is a CSS `conic-gradient` with a solid inner disc — no SVG, no chart library.
- The bars, ticks and 40-cell grid are plain divs.
- `public/icon.svg` (existing PWA icon) is unchanged.
- All emoji currently used as icons (🏠 📆 🎯 ⏱ 📕 🌍 ⚠) are removed. Where an affordance is needed, it's a colored letter/number badge or a dot.

## Copy
All French UI strings are in the screens above, verbatim — reuse them. They deliberately replace the current jargon:
"maîtrise pondérée quotas" → "Ce qui vous coûte le plus de points"; "pénalité couverture inégale / lenteur sous chrono" → moved to Progression; "Valider — j'en suis sûr(e) / pas sûr(e)" → "Vous en êtes sûr(e) ?" + "Oui, sûr(e)" / "Je devine".

Bilingual scope, to settle before building: the prototype keeps the **UI chrome in French** and translates only the explanations (as the app does today). The brief asked for a fully bilingual UI. If that's the target, every string above needs an i18n key and the Arabic/other-language equivalents — that is additional content work, not design work, and `1d` shows what the Arabic chrome looks like when it exists.

## Not designed yet
- The "Réviser" / due-queue screen as a standalone tab (folded into the Home session card).
- Premium / paywall states. The single branch point stays `src/lib/entitlements.ts`; the current gold `Premium` badge is not part of this system and needs a treatment.
- Settings / reset-my-data screen (currently a ghost button at the bottom of the Dashboard).
- Empty first-session state on Home (no attempts yet ⇒ no readiness number, no weak areas).
- Offline / install prompts.

## Files
- `design_handoff_refonte/Refonte.dc.html` — the new design. Four options: `1a` interactive prototype (onboarding → home → session → exam → result), `1b` verdict-first home, `1c` exam-sheet home, `1d` Arabic RTL home. Open in a browser; `1a` is clickable.
- `design_handoff_refonte/Etat actuel.dc.html` — faithful recreation of the current app for comparison (Accueil, Entraîner menu, corrected question, exam in progress).

Source files these were read from, and the ones to change:
`src/index.css` · `src/App.tsx` · `src/views/Dashboard.tsx` · `src/views/Practice.tsx` · `src/views/Exam.tsx` · `src/components/QuestionPlay.tsx` · `src/components/Explanation.tsx`.
Leave alone: `src/lib/*` (scheduler, readiness, draw, stats, store, examModel, entitlements), `content/*`, `scripts/*`.
