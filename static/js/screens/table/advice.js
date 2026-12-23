// Puts the coach's answers into words: the advised action, then its reasons. A reason whose
// text does not exist is left out rather than shown as a code.
import { t, has } from '../../i18n/index.js';
import { nameOf, seatName } from './cards.js';

const CARD = /^(?:[SHDC](?:1[0-4]|[1-9])|T(?:2[01]|1\d|[1-9])|EX)$/;
const BIDS = ['pass', 'petite', 'garde', 'gardeSans', 'gardeContre'];

/** Parameters may name cards, suits, bids or seats: give them their local name. */
function localise(name, value, view) {
  if (Array.isArray(value)) return value.map((v) => localise(name, v, view)).join(', ');
  if (typeof value === 'string') {
    if (CARD.test(value)) return nameOf(value);
    if (BIDS.includes(value)) return t(`bid.${value}`);
    if (/^[SHDC]$/.test(value) && name !== 'n') return t(`card.suit.${value}`);
  }
  if (/^(seat|player|partner|taker)$/.test(name) && Number.isInteger(value) && view.seats[value]) return seatName(view, value);
  return value;
}

export function reasonTexts(reasons, view) {
  return (reasons || []).map(({ code, params }) => {
    const key = `coach.reason.${code}`;
    if (!has(key)) return null;
    const local = Object.fromEntries(Object.entries(params || {}).map(([k, v]) => [k, localise(k, v, view)]));
    return t(key, local);
  }).filter(Boolean);
}

/** One sentence for the advised action, "" if there is none. tense 'do': advice before playing;
 *  'did': what the coach would have done, once the player has acted. */
export function actionText(hint, tense = 'do') {
  const say = (what, params) => t(`table.coach.${tense}.${what}`, params); // i18n: table.coach.did.*
  switch (hint?.kind) {
    case 'bid': return !hint.bid ? '' : hint.bid === 'pass' ? say('pass') : say('bid', { bid: t(`bid.${hint.bid}`) });
    case 'call': return hint.card ? say('call', { card: nameOf(hint.card) }) : '';
    case 'discard': return hint.cards?.length ? say('discard', { cards: hint.cards.map(nameOf).join(', ') }) : '';
    case 'announce': return hint.chelem ? say('slam') : say('noSlam');
    case 'play': return hint.card ? say('play', { card: nameOf(hint.card) }) : '';
    default: return '';
  }
}

const SURE = ['winsSure', 'lastWins']; // "the trick is yours": would sound like praise of the card just played

/**
 * What to say after a mistake: the fault, what the coach would have done, why (reasons that the
 * review borrows from the hint), what it costs. Go lists all of them in f.reasons.
 */
export function feedbackLines(f, view) {
  const borrowed = new Set((f.best?.reasons || []).map((r) => r.code));
  const faults = f.reasons.filter((r) => r.code !== 'cost' && !borrowed.has(r.code));
  const why = f.reasons.filter((r) => borrowed.has(r.code) && !(faults.length && SURE.includes(r.code)));
  const cost = f.reasons.filter((r) => r.code === 'cost');
  const say = (list) => reasonTexts(list, view);
  // The main fault and the better choice come first: the panel may fold what follows.
  return [...say(faults.slice(0, 1)), actionText(f.best, 'did'), ...say([...why, ...faults.slice(1), ...cost])].filter(Boolean);
}

/** What is going on and what to do about it, for the top of the panel. */
export function phaseText(view) {
  const taker = view.taker === 0;
  switch (view.phase) {
    case 'bidding': return t('coach.phase.bidding.bid');
    case 'calling': return taker ? t('coach.phase.calling.call') : t('table.coach.phase.call');
    case 'discarding': return taker ? t('coach.phase.discarding.discard') : t('table.coach.phase.dog');
    case 'announcing': if (taker) return t('coach.phase.announcing.announce'); break;
    case 'playing': case 'trickDone':
      if (view.awaiting === 'play') return view.trick.plays.length ? t('coach.phase.playing.follow') : t('coach.phase.playing.lead');
      break;
    case 'scored': case 'matchOver': return t('table.coach.phase.scored');
    case 'cancelled': return t('table.coach.phase.redeal');
    default: return t('table.coach.phase.deal');
  }
  if (taker) return t('table.coach.phase.attack');
  return view.iAmPartner ? t('table.coach.phase.partner') : t('table.coach.phase.defence');
}
