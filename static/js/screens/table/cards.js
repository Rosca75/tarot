// Card elements of the table and small helpers about cards and names. No rule is decided
// here: Go says what is legal, this only draws and names things.
import { cardBack, cardName, cardSvg, setIndexLetters } from '../../cards/index.js';
import { characterNames } from '../../characters/index.js';
import { state } from '../../state.js';
import { h } from '../../ui/dom.js';
import { t } from '../../i18n/index.js';

const SUITS = ['S', 'H', 'D', 'C'];

/** Name of a card. The 1 of trumps is called the Petit by everybody. */
export const nameOf = (id) => (id === 'T1' ? t('card.petit') : cardName(id, t));
export const isTrump = (id) => id[0] === 'T';
export const isOudler = (id) => id === 'EX' || id === 'T1' || id === 'T21';
export const rankOf = (id) => Number(id.slice(1)) || 0;
/** Groups of the hand: trumps and Excuse, then one group per suit. */
export const groupOf = (id) => (SUITS.includes(id[0]) && id !== 'EX' ? id[0] : 'T');

/** Value of a card in half-points, only used to show the running total of a discard. */
export function halfPoints(id) {
  if (isOudler(id)) return 9;
  return isTrump(id) ? 1 : { 14: 9, 13: 7, 12: 5, 11: 3 }[rankOf(id)] || 1;
}

/** Name shown for a seat: the player's own name, or the proper name of the character. */
export function seatName(view, seat) {
  const s = view.seats[seat];
  if (!s) return '';
  return s.isHuman ? state.settings.playerName || t('common.you') : characterNames[s.character] || s.name;
}

const label = () => t('card.excuse').replace(/^\S+[\s’]/, '');
const front = (id) => `<span class="card-face card-front">${cardSvg(id, { fourColours: state.settings.fourColours, label: label() })}</span>`;
const back = () => `<span class="card-face card-back">${cardBack()}</span>`;

/** One card. tag 'button' for cards one can click; faceDown shows the back and can be flipped. */
export function cardEl(id, { tag = 'div', faceDown = false, states = '', named = true, ...props } = {}) {
  return h(tag, {
    type: tag === 'button' ? 'button' : null,
    role: tag === 'button' ? null : 'img',
    'aria-label': named ? nameOf(id) : null,
    'aria-hidden': named ? null : 'true',
    ...props,
    class: ['card', faceDown ? 'has-back is-face-down' : '', states],
    dataset: { card: id },
    html: `<span class="card-inner">${front(id)}${faceDown ? back() : ''}</span>`,
  });
}

export const backEl = (className = '') => h('div', {
  class: ['card has-back is-face-down', className], 'aria-hidden': 'true', html: `<span class="card-inner">${back()}</span>`,
});

/** A light back for the small fans and flying packets: one shared background image. */
export const miniBack = (props = {}) => h('span', { 'aria-hidden': 'true', ...props, class: ['tb-back', props.class] });

/** Prepares what depends on the language and gives the root its shared card-back image. */
export function prepareCards(root) {
  setIndexLetters([11, 12, 13, 14].map((rank) => t(`card.index.${rank}`))); // i18n: card.index.*
  if (!root.style.getPropertyValue('--back-image')) {
    root.style.setProperty('--back-image', `url("data:image/svg+xml,${encodeURIComponent(cardBack())}")`);
  }
}

/** A row of cards that overlap when there are many; --n lets the CSS choose the overlap. */
export const cardRow = (ids, { className = '', ...options } = {}) =>
  h('div', { class: ['tb-row', className], style: { '--n': String(Math.max(ids.length, 1)) } }, ids.map((id) => cardEl(id, options)));
