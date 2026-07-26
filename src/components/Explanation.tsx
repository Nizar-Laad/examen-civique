import type { Question } from '../lib/types';
import { PRINCIPLE_LABELS } from '../lib/examModel';
import { useAppState } from '../lib/store';
import { isPremium } from '../lib/entitlements';

const RTL_LANGS = new Set(['ar', 'fa']);

/**
 * Panneau d'explication (handoff §5, "Reveal block") : eyebrow accentué,
 * texte traduit d'abord (RTL + Noto Sans Arabic pour ar/fa), texte français
 * sous un séparateur pointillé. En français seul : plein contraste, pas de
 * séparateur.
 */
export default function Explanation({ question }: { question: Question }) {
  const { settings } = useAppState();
  const lang = isPremium() ? settings.explanationLang : 'fr';
  const translated = lang !== 'fr' ? question.explanation[lang] : undefined;
  const isSituation = question.kind === 'situation';

  const eyebrow = isSituation
    ? `Principe testé · ${PRINCIPLE_LABELS[question.principle ?? ''] ?? question.principle}`
    : 'Pourquoi';

  return (
    <div className={`expl-card ${isSituation ? 'situation' : ''}`}>
      <div className="expl-eyebrow">{eyebrow}</div>
      {translated ? (
        <>
          <div className="expl-main" lang={lang} dir={RTL_LANGS.has(lang) ? 'rtl' : 'ltr'}>
            {translated}
          </div>
          <div className="expl-fr">{question.explanation.fr}</div>
        </>
      ) : (
        <div className="expl-main">{question.explanation.fr}</div>
      )}
    </div>
  );
}
