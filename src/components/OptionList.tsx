import type { Question } from '../lib/types';

const LETTERS = ['A', 'B', 'C', 'D'];

interface Props {
  question: Question;
  /** ordre d'affichage (indices originaux), issu de shuffledOptionOrder() */
  order: number[];
  selected: number | null;
  revealed: boolean;
  onSelect: (origIndex: number) => void;
}

/** Liste d'options partagée entre la séance et l'examen blanc (états du handoff §5). */
export default function OptionList({ question, order, selected, revealed, onSelect }: Props) {
  return (
    <div className="opt-list">
      {order.map((origIndex, pos) => {
        let cls = 'opt';
        let mark = '';
        if (revealed) {
          if (origIndex === question.correctIndex) {
            cls += ' correct';
            mark = '✓';
          } else if (origIndex === selected) {
            cls += ' wrong';
            mark = '✗';
          } else {
            cls += ' dim';
          }
        } else if (origIndex === selected) {
          cls += ' selected';
        }
        return (
          <button key={origIndex} className={cls} disabled={revealed} onClick={() => onSelect(origIndex)}>
            <span className="opt-letter">{LETTERS[pos]}</span>
            <span className="opt-label">{question.options[origIndex]}</span>
            {mark && <span className="opt-mark">{mark}</span>}
          </button>
        );
      })}
    </div>
  );
}
