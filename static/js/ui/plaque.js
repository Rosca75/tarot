// The signature element: an enamel Paris street plaque used as a button or a heading.
// Looks and motion are in css/ui.css; this builds the markup and places two enamel chips.
import { h } from './dom.js';
import { play } from '../fx/sound.js';

/** Small stable hash, so a given plaque always has its chips in the same places. */
function hash(text) {
  let n = 2166136261;
  for (const ch of text) n = Math.imul(n ^ ch.codePointAt(0), 16777619) >>> 0;
  return n;
}

function chips(seed) {
  // Chips sit on the rim, where real enamel breaks: one on the top or bottom edge, one on a side.
  const along = 16 + (seed % 62);
  const down = 30 + ((seed >>> 8) % 34);
  const first = (seed & 1) ? { left: `${along}%`, top: '0px' } : { left: `${along}%`, bottom: '0px' };
  const second = (seed & 2) ? { left: '0px', top: `${down}%` } : { right: '0px', top: `${down}%` };
  return [first, second].map((style, i) => h('span', {
    class: ['plaque-chip', i ? 'plaque-chip-small' : ''], style, 'aria-hidden': 'true',
  }));
}

/**
 * plaque({label, sub, size:'sm'|'md'|'lg'|'xl', onClick, disabled, icon, heading, className, attrs})
 * -> <button class="plaque">. With heading: 1..3 it is a fixed <hN> sign instead.
 * The element gets setLabel(label, sub) for live language changes.
 */
export function plaque({ label, sub, size = 'md', onClick, disabled = false, icon, heading, className, attrs } = {}) {
  const labelEl = h('span', { class: 'plaque-label' }, label);
  const subEl = h('span', { class: 'plaque-sub' }, sub);
  subEl.hidden = !sub;
  const face = h('span', { class: 'plaque-face' },
    icon ? h('span', { class: 'plaque-icon', 'aria-hidden': 'true' }, icon) : null,
    h('span', { class: 'plaque-text' }, labelEl, subEl));
  const screws = ['tl', 'tr', 'bl', 'br'].map((at) =>
    h('span', { class: `plaque-screw plaque-screw-${at}`, 'aria-hidden': 'true' }));
  const el = h(heading ? `h${heading}` : 'button', {
    ...(heading ? {} : { type: 'button', disabled }),
    class: ['plaque', `plaque-${size}`, heading ? 'plaque-sign' : '', className],
    ...attrs,
  }, face, screws, chips(hash(String(label))));
  if (!heading) {
    el.addEventListener('pointerenter', () => { if (!el.disabled) play('plaque'); });
    el.addEventListener('click', (e) => { play('select'); onClick?.(e); });
  }
  el.setLabel = (text, second) => {
    labelEl.textContent = text;
    subEl.textContent = second || '';
    subEl.hidden = !second;
  };
  return el;
}

export const createPlaque = plaque;
export default plaque;
