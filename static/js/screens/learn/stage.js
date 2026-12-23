// Draws what a lesson step shows on the mat, from its `view` data. A view may combine several
// parts (a trick and a hand…); render() stacks them in the order below.
import { characterSvg } from '../../characters/index.js';
import { h } from '../../ui/dom.js';
import { t, formatHalf } from '../../i18n/index.js';
import { parseCard } from '../../cards/index.js';
import { backEl, cardEl, cardLine } from './cards.js';
import { SEATS, nameOf, playerName } from './text.js';
import { bidLadder, gauge, slate, sum } from './boards.js';

/** Value of a card in half-points, for the captions of the counting lesson. */
export function halfPoints(card) {
  const { kind, rank } = parseCard(card);
  if (kind === 'excuse' || (kind === 'trump' && (rank === 1 || rank === 21))) return 9;
  return kind === 'trump' ? 1 : Math.max(1, (rank - 10) * 2 + (rank > 10 ? 1 : 0));
}

const CAPTIONS = {
  rank: (card) => t(`card.rank.${parseCard(card).rank}`),
  value: (card) => formatHalf(halfPoints(card)),
};

/** Round portrait with a name and an optional role badge under it. */
export function player(id, { role, mood = 'idle', note } = {}) {
  return h('div', { class: ['lplayer', role ? `lplayer-${role}` : ''], dataset: { who: id } },
    h('span', { class: 'lface', html: characterSvg(id, mood) }),
    h('span', { class: 'lname' }, playerName(id)),
    role || note ? h('span', { class: 'lroles' },
      [note, role && t(`learn.role.${role}`)].filter(Boolean).map((text) => h('span', { class: 'lrole' }, text))) : null);
}

/** The trick as a line, in the order of play. onPick makes its cards clickable. */
function trickLine({ trick, winner, taker, leader = 0 }, onPick) {
  const plays = trick.length ? trick : [];
  const slots = plays.map(([seat, card], i) => h('div', { class: ['lplay', seat === winner ? 'is-winner' : ''] },
    player(SEATS[seat], { role: seat === taker ? 'taker' : '', note: i === 0 ? t('learn.led') : null, mood: seat === winner ? 'happy' : 'idle' }),
    cardEl(card, { onPick, states: seat === winner ? 'is-winning' : '' })));
  // The empty place shows whose turn it is, unless the trick is complete.
  if (slots.length < SEATS.length) {
    const next = plays.length ? (plays[plays.length - 1][0] + 1) % SEATS.length : leader;
    slots.push(h('div', { class: 'lplay is-next' },
      player(SEATS[next], { note: plays.length ? null : t('learn.led') }), h('div', { class: 'lgap card' }, '?')));
  }
  return h('div', { class: 'lrow ltrick', style: { '--n': String(slots.length) } }, slots);
}

/** The trick on the table, everyone at their place (screen left, top, right, bottom). */
export function roundTable(plays = []) {
  const spots = SEATS.map((_, seat) => h('div', { class: ['lspot', `lspot-${seat}`] }));
  for (const [seat, card] of plays) spots[seat].append(cardEl(card));
  const el = h('div', { class: 'ltable' },
    SEATS.map((id, seat) => h('div', { class: ['lseat', `lseat-${seat}`] }, player(id))), spots);
  return { el, spots };
}

function cardRow({ cards, caps }, onPick) {
  const items = cards.map((card) => (caps
    ? h('figure', { class: 'lcap' }, cardEl(card, { onPick }), h('figcaption', { class: 'num' }, CAPTIONS[caps](card)))
    : cardEl(card, { onPick })));
  return h('div', { class: ['lrow', caps ? 'has-caps' : ''], style: { '--n': String(cards.length) } }, items);
}

function handLine({ hand, lit, owner }, onPick) {
  const el = h('div', { class: 'lmine' },
    owner ? player(owner) : h('span', { class: 'llabel' }, t('learn.yourHand')),
    cardLine(hand, { overlap: true, onPick }));
  if (lit) {
    for (const card of el.querySelectorAll('.card')) {
      card.classList.add(lit.includes(card.dataset.card) ? 'is-legal' : 'is-blocked');
    }
  }
  return el;
}

function pairRow({ pairs, hideTotals }) {
  return h('div', { class: 'lrow lpairs', style: { '--n': String(pairs.length) } }, pairs.map((pair) => {
    const total = pair.reduce((sumOf, card) => sumOf + halfPoints(card), 0);
    return h('div', { class: 'lpair' }, pair.map((card) => cardEl(card)),
      h('span', { class: 'lsum num' }, hideTotals ? '?' : formatHalf(total)));
  }));
}

function seatRow({ seats, called }) {
  const row = h('div', { class: 'lseats' }, seats.map(([id, role]) => player(id, { role, mood: role === 'taker' ? 'thinking' : 'idle' })));
  return called ? h('div', { class: 'lcalled' }, row, cardEl(called)) : row;
}

const PILES = { dog: 'term.dog', discard: 'term.discard', tricks: 'term.tricks' };
function pileRow({ piles }) {
  return h('div', { class: 'lpiles' }, piles.map(([label, count]) => h('div', { class: 'lpile' },
    h('div', { class: 'lstack' }, [0, 1, 2].map(() => backEl())),
    h('span', { class: 'lsum num' }, count),
    h('span', { class: 'llabel' }, PILES[label] ? t(PILES[label]) : playerName(label)))));
}

function dogRow({ dog }) {
  const row = h('div', { class: 'ldog' }, h('span', { class: 'llabel' }, t('term.dog')),
    h('div', { class: 'lrow', style: { '--n': String(dog.length) } }, dog.map((card) => cardEl(card, { faceDown: true }))));
  row.reveal = () => { for (const card of row.querySelectorAll('.card')) turnUp(card); };
  return row;
}

function turnUp(card) {
  card.classList.remove('is-face-down');
  card.setAttribute('aria-label', nameOf(card.dataset.card));
  card.title = nameOf(card.dataset.card);
}

const ARROW = '<svg viewBox="0 0 80 28"><path d="M4 14h66M56 4l14 10-14 10" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg>';
function swapRow({ swap: [kept, given] }) {
  const way = (card, back) => h('div', { class: ['lway', back ? 'is-back' : ''] },
    cardEl(card), h('span', { class: 'larrow', 'aria-hidden': 'true', html: ARROW }));
  return h('div', { class: 'lswap' }, player('you', { mood: 'happy' }),
    h('div', { class: 'lways' }, way(kept, true), way(given, false)), player('marcel'));
}

const said = (view) => h('div', { class: 'lseats' }, view.said.map(([id, bid]) => h('div', { class: 'lsaid' },
  player(id, { mood: 'happy' }), h('span', { class: 'lspeech display' }, t(`bid.${bid}`)))));

// [key of the view, renderer]: the order is the order on the mat.
const PARTS = [
  ['fan', (v) => h('div', { class: 'lfan' }, v.fan.map((card, i) => h('div', {
    class: 'lblade', style: { '--turn': `${(i - (v.fan.length - 1) / 2) * 9}deg` },
  }, cardEl(card))))],
  ['rows', (v) => h('div', { class: 'lrows', style: { '--rows': String(v.rows.length) } },
    v.rows.map((cards) => cardLine(cards, { overlap: true })))],
  ['cards', cardRow],
  ['table', (v) => roundTable(v.table).el],
  ['said', said],
  ['trick', trickLine],
  ['seats', seatRow],
  ['dog', dogRow],
  ['piles', pileRow],
  ['pairs', pairRow],
  ['swap', swapRow],
  ['bids', bidLadder],
  ['sum', sum],
  ['gauge', gauge],
  ['prizes', slate],
  ['list', slate],
  ['hand', handLine],
];

/**
 * Fills the mat. picks: { from: 'trick'|'hand'|'cards', onPick(card, el) } makes one part clickable.
 * prefix: key of the step, for the texts that belong to the picture.
 */
export function render(stage, view = {}, prefix = '', picks = {}) {
  const parts = PARTS.filter(([key]) => view[key] !== undefined).map(([key, draw]) => {
    const el = draw(view, picks.from === key ? picks.onPick : undefined, prefix);
    el.classList.add('lpart', `lpart-${key}`);
    return el;
  });
  stage.classList.toggle('has-hand', Boolean(view.hand) && parts.length > 1);
  stage.replaceChildren(...parts);
  return parts;
}
