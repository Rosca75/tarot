// Verdicts of the exercises, without DOM so that node tests can run through every answer.
// The expected answers are data (lessons/*.js): nothing here knows the rules of the game.
import { parseCard } from '../../cards/index.js';

/** Verdict on one click or one answer: { ok, why } where `why` is a reason token (see text.js). */
export function judge(step, answer, at = 0) {
  if (step.kind === 'sort') return verdict(step.answer[at] === answer, step.no[answer]);
  if (step.kind === 'hand') {
    const trick = step.tricks[at];
    return verdict(expectedPlay(trick) === answer, trick.no[answer]);
  }
  if (step.kind === 'count') return verdict(step.total === answer, answer < step.total ? '@low' : '@high');
  if (Array.isArray(step.answer)) return verdict(step.answer.includes(answer), step.no[answer]);
  return verdict(step.answer === answer, step.no?.[answer]);
}

const verdict = (ok, why) => (ok ? { ok } : { ok, why });

/** The card the player should put in a scripted trick, and the seat of each play. */
export const expectedPlay = (trick) => trick.plays[seatsOf(trick).indexOf(0)];
export const seatsOf = (trick) => trick.plays.map((_, i) => (trick.leader + i) % trick.plays.length);

/** Reason token when a card may not go to the discard, or null. */
export function discardRefusal(card) {
  const { kind, rank } = parseCard(card);
  if (kind === 'excuse' || (kind === 'trump' && (rank === 1 || rank === 21))) return '@oudler';
  if (kind === 'trump') return '@keepTrump';
  return rank === 14 ? '@king' : null;
}

/** A discard is good when at least one suit is gone, very good (`best`) when two are. */
export function judgeDiscard(step, cards) {
  const left = step.hand.filter((card) => !cards.includes(card));
  const gone = ['S', 'H', 'D', 'C'].filter((suit) => !left.some((card) => card[0] === suit)).length;
  return gone ? { ok: true, best: gone > 1 } : { ok: false, why: 'spread' };
}
