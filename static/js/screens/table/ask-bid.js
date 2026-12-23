// The auction: the five answers in a row, from the weakest to the strongest. Those that are
// too low stay visible but closed, so the buttons never change place.
import { h } from '../../ui/dom.js';
import { t, tn } from '../../i18n/index.js';
import { isOudler } from './cards.js';

const BIDS = ['pass', 'petite', 'garde', 'gardeSans', 'gardeContre'];
const TIMES = { petite: 1, garde: 2, gardeSans: 4, gardeContre: 6 };
const TARGETS = [56, 51, 41, 36]; // points needed with 0, 1, 2, 3 oudlers (docs/03-RULES.md)

/** The four targets, with a mark on the one that matches the oudlers in hand. */
function targets(held) {
  return h('div', { class: 'tb-targets' },
    h('span', { class: 'tb-targets-text' }, tn('table.bid.oudlers', held)),
    h('ol', { class: 'tb-targets-list' }, TARGETS.map((points, n) => h('li', {
      class: n === held ? 'is-now' : '', title: tn('table.bid.target', n, { points }),
    }, h('small', null, tn('table.oudlers', n)), h('b', { class: 'num' }, String(points))))));
}

export function createBidding(view, { act }) {
  const buttons = BIDS.map((bid) => h('button', {
    type: 'button', class: `tb-bid is-${bid}`, disabled: !view.legalBids.includes(bid), dataset: { bid },
    onClick: () => act('bid', bid),
  },
  h('span', { class: 'tb-bid-name' }, t(`bid.${bid}`)),
  h('span', { class: 'tb-bid-hint' }, t(`table.bid.${bid}`)), // i18n: table.bid.*
  TIMES[bid] ? h('span', { class: 'tb-bid-times num' }, `×${TIMES[bid]}`) : null));
  const el = h('div', { class: 'tb-ask tb-ask-bid', role: 'group', 'aria-label': t('table.turn.bid') },
    targets(view.hand.filter(isOudler).length),
    h('div', { class: 'tb-bids' }, buttons));
  return {
    el, arrows: true,
    focus: () => buttons[0].focus({ preventScroll: true }),
    suggest(hint) {
      for (const b of buttons) b.classList.toggle('is-suggested', b.dataset.bid === hint?.bid);
    },
  };
}
