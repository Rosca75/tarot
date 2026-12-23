// The one sentence above the hand: whose turn it is and, for the human, what the rules ask.
import { t } from '../../i18n/index.js';
import { rankOf, seatName } from './cards.js';

/** Why a card is refused, with the suit or the trump concerned. Go gives the reason. */
export function refusalText(view) {
  const { plays } = view.trick;
  const led = ledSuit(plays);
  switch (view.blockedReason) {
    case 'mustFollowSuit': return t('table.refuse.follow', { suit: t(`card.suit.${led}`) }); // i18n: card.suit.*
    case 'mustTrump': return led === 'T' ? t('table.refuse.trumps') : t('table.refuse.ruff', { suit: t(`card.suit.${led}`) });
    case 'mustOvertrump': return t('table.refuse.over', { n: highestTrump(plays) });
    case 'calledSuitForbidden': return t('table.refuse.lead', { suit: t(`card.suit.${view.contract.called[0]}`) });
    default: return t(`error.${view.blockedReason || 'unknown'}`); // i18n: error.*
  }
}

/** Suit asked for in the trick: 'T' for trumps, null when nothing fixes it yet. */
export function ledSuit(plays) {
  const first = plays.find((p) => p.card !== 'EX');
  return first ? first.card[0] : null;
}

const highestTrump = (plays) => Math.max(0, ...plays.filter((p) => p.card[0] === 'T').map((p) => rankOf(p.card)));

function playText(view) {
  const { plays } = view.trick;
  const led = ledSuit(plays);
  const over = highestTrump(plays);
  switch (view.blockedReason) {
    case 'mustFollowSuit': return t('table.play.follow', { suit: t(`card.suit.${led}`) }); // i18n: card.suit.*
    case 'mustTrump': return led === 'T' ? t('table.play.trumps') : t('table.play.ruff');
    case 'mustOvertrump': return t('table.play.over', { n: over });
    case 'calledSuitForbidden': return t('table.play.lead');
    default: return led ? t('table.play.any') : t('table.play.lead');
  }
}

export function statusText(view) {
  switch (view.awaiting) {
    case 'bid': return t('table.turn.bid');
    case 'call': return t('table.turn.call');
    case 'discard': return t('table.turn.discard');
    case 'announce': return t('table.turn.announce');
    case 'play': return playText(view);
    case 'nextDeal': case 'gameOver': return '';
    default:
  }
  if (view.phase === 'none') return t('table.wait.deal');
  if (view.phase === 'cancelled') return t('table.wait.redeal');
  if (view.phase === 'trickDone') return view.trick.winning === 0 ? t('table.wait.trick.me') : t('table.wait.trick', { name: seatName(view, view.trick.winning) });
  if (view.turn < 1) return '';
  const name = seatName(view, view.turn);
  const key = { bidding: 'bid', calling: 'call', discarding: 'discard', announcing: 'discard' }[view.phase] || 'play';
  return t(`table.wait.${key}`, { name }); // i18n: table.wait.*
}
