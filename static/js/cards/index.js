// Public face of the card art: SVG strings for the 78 cards and the back.

import { courtPanel, excuseFrame, sheet, suitIndex, trumpFrame } from './frame.js';
import { pipArt } from './pips.js';
import { courtArt } from './courts.js';
import { backArt } from './back.js';
import { excuseArt, trumpArt } from './trumps.js';

const SUITS = ['S', 'H', 'D', 'C'];

// Corner letters of the courts; the texts card.index.11..14 give them in each language.
let letters = ['V', 'C', 'D', 'R'];
let excuseWord = 'Excuse';
const drawings = new Map(); // what is asked for → SVG whose ids still carry the marker
let copies = 0;

/** Sets the four court letters [valet, cavalier, dame, roi]; cards drawn later use them. */
export function setIndexLetters(next) {
  if (!Array.isArray(next) || next.length !== 4) return;
  letters = next.map(String);
  drawings.clear();
}

/** The words printed on the cards, in the language of `t`: court letters and the Excuse. */
export function syncCardWords(t) {
  setIndexLetters([11, 12, 13, 14].map((rank) => t(`card.index.${rank}`))); // i18n: card.index.*
  excuseWord = t('card.excuse').replace(/^\S+[\s’]/, ''); // without the article: "The Excuse"
}

/** "H12" → {suit:'H', rank:12, kind:'court'}; kinds: pip, court, trump, excuse. null if unknown. */
export function parseCard(id) {
  if (id === 'EX') return { suit: null, rank: 0, kind: 'excuse' };
  const m = /^([SHDCT])([1-9]\d?)$/.exec(id);
  if (!m) return null;
  const rank = Number(m[2]);
  if (m[1] === 'T') return rank <= 21 ? { suit: 'T', rank, kind: 'trump' } : null;
  if (rank > 14) return null;
  return { suit: m[1], rank, kind: rank > 10 ? 'court' : 'pip' };
}

/** Localised name; `t(key, params)` is the translation function. */
export function cardName(id, t) {
  const card = parseCard(id);
  if (!card) return '';
  if (card.kind === 'excuse') return t('card.excuse');
  if (card.kind === 'trump') return t('card.trump', { n: card.rank });
  return t('card.of', { rank: t(`card.rank.${card.rank}`), suit: t(`card.suit.${card.suit}`) });
}

/** The 78 card ids, suits first. */
export function allCards() {
  const ids = SUITS.flatMap((s) => Array.from({ length: 14 }, (_, i) => `${s}${i + 1}`));
  for (let n = 1; n <= 21; n++) ids.push(`T${n}`);
  return [...ids, 'EX'];
}

function inside(card, fourColours, label) {
  if (card.kind === 'excuse') return excuseFrame(excuseArt(), label);
  if (card.kind === 'trump') return trumpFrame(card.rank, trumpArt(card.rank), card.rank === 1 || card.rank === 21);
  if (card.kind === 'pip') return pipArt(card.suit, card.rank, fourColours) + suitIndex(String(card.rank), card.suit, fourColours);
  const { half, colours } = courtArt(card.suit, card.rank);
  return courtPanel(half, colours) + suitIndex(letters[card.rank - 11], card.suit, fourColours);
}

// Puts a marker at the end of each id and of each reference to it. The marker becomes a
// number on every call, so the same card can be in the page several times.
const MARK = '\u0001';
const markIds = (svg) =>
  svg
    .replace(/\bid="([^"]+)"/g, `id="$1${MARK}"`)
    .replace(/url\(#([^)]+)\)/g, `url(#$1${MARK})`)
    .replace(/href="#([^"]+)"/g, `href="#$1${MARK}"`);

function stamped(key, draw) {
  let svg = drawings.get(key);
  if (!svg) drawings.set(key, (svg = markIds(draw())));
  return svg.replaceAll(MARK, `-k${++copies}`);
}

/**
 * Complete <svg> of a card, ready for innerHTML.
 * title: accessible name (without it the drawing is hidden from screen readers).
 * label: word printed on the Excuse (by default the one set by syncCardWords).
 */
export function cardSvg(id, { fourColours = false, title = '', label = excuseWord } = {}) {
  const card = parseCard(id);
  if (!card) return cardBack({ title });
  return stamped([id, fourColours, title, label].join('|'), () => sheet(inside(card, fourColours, label), title));
}

export function cardBack({ title = '' } = {}) {
  return stamped(`back|${title}`, () => sheet(backArt(), title));
}

/**
 * HTML of a card styled by cards.css, for innerHTML. `faceDown` starts it on its back;
 * toggling the class is-face-down turns it over. `both` includes the back (needed to turn).
 */
export function cardMarkup(id, { faceDown = false, both = faceDown, states = '', ...options } = {}) {
  const front = id ? `<span class="card-face card-front">${cardSvg(id, options)}</span>` : '';
  const back = both || !id ? `<span class="card-face card-back">${cardBack()}</span>` : '';
  const classes = ['card', back ? 'has-back' : '', !id || faceDown ? 'is-face-down' : '', states].filter(Boolean).join(' ');
  return `<div class="${classes}"${id ? ` data-card="${id}"` : ''}><span class="card-inner">${front}${back}</span></div>`;
}
