import { createEmptyCard, fsrs, Rating, type Card } from 'ts-fsrs';

const f = fsrs({ enable_fuzz: true });

export interface SerializedCard {
  qid: string;
  card: Card; // ts-fsrs Card (dates sérialisées en ISO par JSON)
}

function reviveCard(c: Card): Card {
  return {
    ...c,
    due: new Date(c.due),
    last_review: c.last_review ? new Date(c.last_review) : undefined,
  };
}

export function newCard(): Card {
  return createEmptyCard(new Date());
}

/**
 * Note FSRS dérivée de la réponse + la confiance déclarée :
 * faux → Again ; juste mais "pas sûr" (deviné) → Hard, la carte revient vite ;
 * juste et sûr → Good. "Deviné juste" n'est pas un savoir acquis.
 */
export function rate(card: Card, correct: boolean, confident: boolean | undefined): Card {
  const rating = !correct ? Rating.Again : confident === false ? Rating.Hard : Rating.Good;
  return f.next(reviveCard(card), new Date(), rating).card;
}

export function isDue(card: Card, now = new Date()): boolean {
  return new Date(card.due) <= now;
}
