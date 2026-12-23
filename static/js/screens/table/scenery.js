// The marble table seen from above, its mat and, in the middle, a cast-iron tree grate like
// the ones on the back of the cards. Quiet on purpose: the cards are what one looks at.
import { h } from '../../ui/dom.js';

function grate() {
  const ray = (from, to, count, shift = 0) => Array.from({ length: count }, (_, i) =>
    `<path d="M0-${from}V-${to}" transform="rotate(${((i + shift) * 360) / count})"/>`).join('');
  return `<svg viewBox="-100 -100 200 200" class="tb-grate" aria-hidden="true" focusable="false"><g fill="none" stroke="currentColor" stroke-linecap="round">
<g stroke-width="2.600">${ray(38, 56, 24)}${ray(66, 80, 48, 0.5)}</g>
<g stroke-width="1.200"><circle r="30"/><circle r="61"/><circle r="86"/><circle r="91"/></g></g></svg>`;
}

export const scenery = () => h('div', { class: 'tb-scenery', 'aria-hidden': 'true' }, h('div', { class: 'tb-table' }), h('div', { class: 'tb-centre', html: grate() }));
