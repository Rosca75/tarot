// The contract on its enamel plaque: who plays what, the oudlers already won or lost by the
// attack and the points it needs for now. A click opens the details. All figures come from Go.
import { h } from '../../ui/dom.js';
import { t, tn, formatHalf } from '../../i18n/index.js';
import { openDialog } from '../../ui/dialog.js';
import { play } from '../../fx/sound.js';
import { cardEl, nameOf, seatName } from './cards.js';

const OUDLERS = ['T1', 'T21', 'EX'];
const TARGETS = [56, 51, 41, 36]; // points needed with 0, 1, 2, 3 oudlers (docs/03-RULES.md)

export const targetWith = (oudlers) => TARGETS[Math.min(3, oudlers)];

/** The four targets, with a mark on the one that matches `held` oudlers. */
export function targetsList(held) {
  return h('ol', { class: 'tb-targets-list' }, TARGETS.map((points, n) => h('li', {
    class: n === held ? 'is-now' : '', title: tn('table.bid.target', n, { points }),
  }, h('small', null, tn('table.oudlers', n)), h('b', { class: 'num' }, String(points)))));
}

const started = (view) => !['bidding', 'calling', 'discarding', 'announcing'].includes(view.phase);
const fate = (c, id) => (c.won.includes(id) ? 'won' : c.lost.includes(id) ? 'lost' : 'open');

/** The three oudlers as little enamel studs: lit once the attack has them, crossed out if lost. */
const studs = (c) => h('span', { class: 'tb-studs', 'aria-hidden': 'true' }, OUDLERS.map((id) =>
  h('span', { class: `num is-${fate(c, id)}` }, id === 'EX' ? '★' : id.slice(1))));

function details(view) {
  const c = view.contract;
  const line = (label, value) => h('p', { class: 'tb-contract-line' }, h('span', null, label), h('b', null, value));
  const shown = view.seats.filter((s) => s.poignee).map((s) =>
    line(t('table.bill.handful', { name: t(`rules.handful.${s.poignee}`) }), seatName(view, s.seat))); // i18n: rules.handful.*
  return [
    line(t('role.taker'), seatName(view, c.taker)),
    c.called ? line(t('table.contract.called'), nameOf(c.called)) : null,
    line(t('table.contract.times'), `×${c.multiplier}`),
    c.chelem ? line(t('term.slam'), t('table.contract.slam')) : null, shown,
    h('h3', null, t('table.contract.targets')), targetsList(c.won.length),
    h('div', { class: 'tb-contract-oudlers' }, OUDLERS.map((id) => h('figure', { class: `is-${fate(c, id)}` },
      cardEl(id), h('figcaption', null, t(`table.contract.${fate(c, id)}`))))), // i18n: table.contract.*
  ];
}

export function openContract(view) {
  return openDialog({
    title: `${t(`bid.${view.contract.bid}`)} ×${view.contract.multiplier}`, content: h('div', { class: 'tb-contract-more' }, details(view)),
    className: 'tb-contract-dialog', actions: [{ label: t('common.close'), variant: 'primary', autofocus: true }],
  });
}

/** The plaque of the top bar. */
export function createPlate(open) {
  const el = h('button', { type: 'button', class: 'tb-contract', hidden: true, title: t('table.contract.see'), onClick: () => { play('select'); open(); } });
  function render(view) {
    const c = view.contract;
    el.hidden = !c;
    if (!c) return;
    el.replaceChildren(...[
      h('b', null, t(`bid.${c.bid}`)),
      h('span', { class: 'tb-contract-who' }, seatName(view, c.taker)),
      c.called && h('span', { class: 'tb-contract-call', title: t('table.called', { card: nameOf(c.called) }) }, '+', cardEl(c.called)),
      c.chelem && h('span', { class: 'tb-contract-slam' }, t('term.slam')),
      started(view) && studs(c),
      started(view) && h('span', { class: 'tb-contract-target num' }, t('table.contract.target', { points: formatHalf(c.target) })),
    ].filter(Boolean));
  }
  return { el, render };
}
