// The pictures of the lessons that are not cards: bids, sums, the gauge of points, the café slate.
import { h } from '../../ui/dom.js';
import { t } from '../../i18n/index.js';

/** Points the taker needs, by number of oudlers (docs/03-RULES.md, Score). */
export const TARGETS = [56, 51, 41, 36];
const ALL_POINTS = 91;
const TIMES = { petite: 1, garde: 2, gardeSans: 4, gardeContre: 6 };

/** The bids as steps going up. */
export const bidLadder = ({ bids }) => h('ol', { class: 'lbids' }, bids.map((bid, i) =>
  h('li', { class: 'lbid', style: { '--step': String(i) } },
    h('strong', null, t(`bid.${bid}`)), h('span', { class: 'num' }, `×${TIMES[bid]}`))));

const SIGNS = ['', '+', '', '='];

/** (25 + gap) × bid = total, as blocks with captions. */
export function sum({ sum: blocks, bid }, _, prefix) {
  const root = prefix.replace(/\.\w+$/, '.base');
  const caption = (name) => (name === 'bid' && bid ? t(`bid.${bid}`) : t(`${root}.cap.${name}`));
  const block = ([name, value]) => h('div', { class: ['lblock', `lblock-${name}`] },
    h('b', { class: 'num' }, value), h('span', null, caption(name)));
  const [base, gap, times, total] = blocks.map(block);
  return h('div', { class: 'lsumup' }, '(', base, SIGNS[1], gap, ')', times, SIGNS[3], total);
}

const at = (points) => `${(points / ALL_POINTS) * 100}%`;

/** The 91 points as a line: what the taker has, and the target for 0 to 3 oudlers. */
export function gauge({ gauge: points, flags }) {
  const bar = h('div', { class: 'lgauge-bar' },
    h('span', { class: 'lgauge-fill', style: { width: at(points) } }, h('b', { class: 'num' }, points)),
    flags ? null : h('b', { class: 'lgauge-rest num' }, '?'));
  const marks = flags ? TARGETS.map((need, oudlers) => h('span', { class: ['lflag', `lflag-${oudlers}`], style: { left: at(need) } },
    h('b', { class: 'num' }, need), h('i', { 'aria-hidden': 'true' }, '★'.repeat(oudlers) || '–'),
    h('span', { class: 'sr-only' }, t(`learn.oudlers.${oudlers}`)))) : null;
  return h('div', { class: ['lgauge', flags ? 'has-flags' : ''] },
    h('div', { class: 'lgauge-ends' }, h('span', null, t('learn.role.taker')), h('span', null, flags ? '' : t('learn.role.defender'))),
    marks ? h('div', { class: 'lflags' }, marks) : null, bar,
    h('div', { class: 'lgauge-ends num' }, h('span', null, '0'), h('span', null, ALL_POINTS)));
}

/** Rows written in chalk on the slate of the café. `current` underlines one of them. */
export function chalk(rows, current = -1) {
  return h('ul', { class: 'lslate' }, rows.map(([label, value], i) => h('li', { class: i === current ? 'is-on' : '' },
    h('span', null, label), value === undefined ? null : h('b', { class: 'num' }, value))));
}

export function slate(view, _, prefix) {
  const rows = view.prizes || view.list.map((name) => [name]);
  return chalk(rows.map(([name, points]) => [t(`${prefix}.row.${name}`), points === undefined ? undefined : `+${points}`]));
}
