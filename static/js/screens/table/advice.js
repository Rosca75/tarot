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

/** One sentence for the advised action, "" if there is none. */
export function actionText(hint) {
  switch (hint?.kind) {
    case 'bid': return !hint.bid ? '' : hint.bid === 'pass' ? t('table.coach.do.pass') : t('table.coach.do.bid', { bid: t(`bid.${hint.bid}`) });
    case 'call': return hint.card ? t('table.coach.do.call', { card: nameOf(hint.card) }) : '';
    case 'discard': return hint.cards?.length ? t('table.coach.do.discard', { cards: hint.cards.map(nameOf).join(', ') }) : '';
    case 'announce': return hint.chelem ? t('table.coach.do.slam') : t('table.coach.do.noSlam');
    case 'play': return hint.card ? t('table.coach.do.play', { card: nameOf(hint.card) }) : '';
    default: return '';
  }
}
