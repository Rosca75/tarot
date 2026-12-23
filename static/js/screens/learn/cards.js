// Card elements of the lessons, on top of css/cards.css.
import { cardBack, cardSvg } from '../../cards/index.js';
import { state } from '../../state.js';
import { h } from '../../ui/dom.js';
import { t } from '../../i18n/index.js';
import { animate } from '../../fx/anim.js';
import { nameOf } from './text.js';

const svgOf = (id) => cardSvg(id, { fourColours: state.settings.fourColours, label: t('card.excuse').replace(/^\S+[\s’]/, '') });
const face = (svg, side) => `<span class="card-face card-${side}">${svg}</span>`;

/** A card. With onPick it is a button; otherwise a picture with a name. */
export function cardEl(id, { onPick, states = '', faceDown = false } = {}) {
  const props = {
    class: ['card', faceDown ? 'has-back is-face-down' : '', states],
    'aria-label': faceDown ? t('term.dog') : nameOf(id), title: faceDown ? null : nameOf(id),
    dataset: { card: id },
    html: `<span class="card-inner">${face(svgOf(id), 'front')}${faceDown ? face(cardBack(), 'back') : ''}</span>`,
  };
  if (!onPick) return h('div', { ...props, role: 'img' });
  return h('button', { ...props, type: 'button', onClick: (e) => onPick(id, e.currentTarget) });
}

/** The back of a card, for piles. */
export const backEl = () => h('div', {
  class: 'card has-back is-face-down', 'aria-hidden': 'true',
  html: `<span class="card-inner">${face(cardBack(), 'back')}</span>`,
});

/** A line of cards; `overlap` squeezes them like a hand held in a fan. */
export function cardLine(cards, { overlap = false, className = '', ...options } = {}) {
  return h('div', { class: [overlap ? 'lhand' : 'lrow', className], style: { '--n': String(cards.length) } },
    cards.map((id) => cardEl(id, options)));
}

const TICK = '<svg viewBox="0 0 24 24"><path d="M5 12.5l4.6 4.6L19 7.4" fill="none" stroke="#fff" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';

/** Green tick on a right answer. */
export function markRight(el) {
  if (el.classList.contains('is-right')) return;
  el.classList.remove('is-suggested', 'is-legal');
  el.classList.add('is-right');
  el.append(h('span', { class: 'lmark', 'aria-hidden': 'true', html: TICK }));
}

/** A small "no" of the head. */
export const shake = (el) => animate(el, [
  { transform: 'none' }, { transform: 'translateX(-7px)' }, { transform: 'translateX(6px)' },
  { transform: 'translateX(-4px)' }, { transform: 'none' },
], { duration: 320, easing: 'ease-out' });

/** Left and right arrows move along the cards of a group. */
export function arrowKeys(root) {
  root.addEventListener('keydown', (e) => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (!step || e.target.tagName === 'INPUT') return;
    const all = [...root.querySelectorAll('button:not([disabled])')];
    const at = all.indexOf(e.target);
    if (at < 0) return;
    e.preventDefault();
    all[(at + step + all.length) % all.length].focus();
  });
}
