import { useEffect, useMemo, useRef, useState } from 'react';
import type { Question } from '../lib/types';
import { PRINCIPLE_LABELS, SUBTHEME_LABELS } from '../lib/examModel';
import { shuffledOptionOrder } from '../lib/draw';

const LETTERS = ['A', 'B', 'C', 'D'];

interface Props {
  question: Question;
  /** exam: pas de feedback ni confiance ; practice: confiance + feedback + explication */
  mode: 'exam' | 'practice';
  /** appelé une fois la question terminée */
  onDone: (chosenIndex: number, correct: boolean, ms: number, confident?: boolean) => void;
  /** en mode exam : réponse déjà choisie si l'utilisateur revient en arrière */
  initialChoice?: number | null;
  /** en mode exam : notifie chaque changement de sélection */
  onSelect?: (chosenIndex: number) => void;
}

export default function QuestionPlay({ question, mode, onDone, initialChoice, onSelect }: Props) {
  const order = useMemo(() => shuffledOptionOrder(question), [question]);
  const [selected, setSelected] = useState<number | null>(initialChoice ?? null);
  const [revealed, setRevealed] = useState(false);
  const startRef = useRef(Date.now());

  useEffect(() => {
    setSelected(initialChoice ?? null);
    setRevealed(false);
    startRef.current = Date.now();
  }, [question, initialChoice]);

  const correct = selected === question.correctIndex;

  function choose(origIndex: number) {
    if (revealed) return;
    setSelected(origIndex);
    onSelect?.(origIndex);
  }

  function confirm(confident: boolean) {
    if (selected === null || revealed) return;
    setRevealed(true);
    onDone(selected, selected === question.correctIndex, Date.now() - startRef.current, confident);
  }

  return (
    <div className="card">
      <div>
        {question.kind === 'situation' ? (
          <span className="badge situation">Mise en situation</span>
        ) : (
          <span className="badge theme">{SUBTHEME_LABELS[question.subTheme] ?? question.theme}</span>
        )}
        {question.review && <span className="badge review-flag">contenu à vérifier</span>}
      </div>
      <p className="prompt">{question.prompt}</p>

      {order.map((origIndex, pos) => {
        let cls = 'btn option';
        if (revealed && mode === 'practice') {
          if (origIndex === question.correctIndex) cls += ' correct';
          else if (origIndex === selected) cls += ' wrong';
        } else if (origIndex === selected) cls += ' selected';
        return (
          <button key={origIndex} className={cls} disabled={revealed} onClick={() => choose(origIndex)}>
            <span className="letter">{LETTERS[pos]}</span>
            <span>{question.options[origIndex]}</span>
          </button>
        );
      })}

      {mode === 'practice' && !revealed && (
        <div className="confidence-row">
          <button className="btn sure" disabled={selected === null} onClick={() => confirm(true)}>
            Valider — j'en suis sûr(e)
          </button>
          <button className="btn unsure" disabled={selected === null} onClick={() => confirm(false)}>
            Valider — pas sûr(e)
          </button>
        </div>
      )}

      {mode === 'practice' && revealed && (
        <>
          {question.kind === 'situation' && question.principle && (
            <div className="explanation principle-box">
              <strong>Principe testé : {PRINCIPLE_LABELS[question.principle] ?? question.principle}</strong>
              <div style={{ marginTop: 6 }}>{question.explanation.fr}</div>
            </div>
          )}
          {question.kind !== 'situation' && (
            <div className="explanation">
              <strong>{correct ? 'Correct.' : 'Incorrect.'}</strong> {question.explanation.fr}
            </div>
          )}
        </>
      )}
    </div>
  );
}
