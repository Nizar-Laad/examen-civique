import type { Question } from '../lib/types';
import { PRINCIPLE_LABELS } from '../lib/examModel';
import { useAppState } from '../lib/store';
import { isPremium } from '../lib/entitlements';

const RTL_LANGS = new Set(['ar', 'fa']);

/**
 * Explication d'une question, dans la langue choisie par l'utilisateur.
 * La question reste en français (comme à l'examen) ; seule l'explication
 * est traduite. Quand une langue étrangère est choisie, le texte français
 * reste affiché en dessous pour ancrer le vocabulaire de l'examen.
 */
export default function Explanation({ question, verdict }: { question: Question; verdict?: string }) {
  const { settings } = useAppState();
  const lang = isPremium() ? settings.explanationLang : 'fr';
  const translated = lang !== 'fr' ? question.explanation[lang] : undefined;
  const isSituation = question.kind === 'situation';

  const principleHeader = isSituation && question.principle && (
    <strong>Principe testé : {PRINCIPLE_LABELS[question.principle] ?? question.principle}</strong>
  );

  return (
    <div className={`explanation ${isSituation ? 'principle-box' : ''}`}>
      {principleHeader}
      {verdict && !isSituation && <strong>{verdict}</strong>}
      {translated ? (
        <>
          <div lang={lang} dir={RTL_LANGS.has(lang) ? 'rtl' : 'ltr'} className="explanation-main">
            {translated}
          </div>
          <div className="explanation-fr-fallback">{question.explanation.fr}</div>
        </>
      ) : (
        <div className="explanation-main">{question.explanation.fr}</div>
      )}
    </div>
  );
}
