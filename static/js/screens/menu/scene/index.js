// Builds the street corner: layers, regulars, table and hand of cards. All positions are in
// scene units (CSS variable --u, see menu.css); the stage is 860 × 900 units.
import { h, clear } from '../../../ui/dom.js';
import { cardSvg, setIndexLetters } from '../../../cards/index.js';
import { t } from '../../../i18n/index.js';
import { mouseFull } from '../../../characters/index.js';
import { paletteOf, phaseAt } from './palette.js';
import { skySvg, farSvg, cloudSvg, flockSvg, glitterSvg } from './backdrop.js';
import { cafeSvg } from './cafe.js';
import { tableSvg, furnitureSvg, steamSvg } from './terrace.js';
import { coletteSvg, gastonSvg } from './locals.js';
import { wallSvg, glowSvg } from './wall.js';

/** Element placed on the stage: box = [x, y, width, height] in units. */
export function put(cls, [x, y, w, hgt], html, tag = 'div', props = {}) {
  return h(tag, {
    ...props, class: ['mn-put', cls], html,
    style: { '--x': x, '--y': y, '--w': w, '--h': hgt },
  });
}

const HANDS = [
  ['EX', 'T21', 'T14', 'H14', 'S13', 'D12', 'C11'],
  ['T21', 'T18', 'T1', 'S14', 'H13', 'C13', 'D11'],
  ['EX', 'T20', 'T16', 'D14', 'C14', 'H12', 'S11'],
  ['T21', 'T12', 'T7', 'H11', 'S12', 'D13', 'C12'],
  ['T17', 'T9', 'T4', 'C14', 'D14', 'S14', 'H14'],
];
let hand = 0;

/** Moves on to the next hand, in turn. */
export const nextHand = () => { hand = (hand + 1) % HANDS.length; };

/** The current hand: seven real cards fanned at the bottom of the window, letters in the current language. */
export function fanCards(fourColours) {
  setIndexLetters([t('card.index.11'), t('card.index.12'), t('card.index.13'), t('card.index.14')]);
  const ids = HANDS[hand];
  return ids.map((id, i) => h('span', {
    class: 'mn-card', html: cardSvg(id, { fourColours }), style: { '--i': i - (ids.length - 1) / 2 },
  }));
}

function trickOnTable(fourColours) {
  return h('div', { class: 'mn-trick' }, ['T8', 'T11', 'T3'].map((id, i) =>
    h('span', { class: 'mn-trick-card', html: cardSvg(id, { fourColours }), style: { '--i': i } })));
}

const layer = (name, ...children) => h('div', { class: ['mn-layer', `mn-layer-${name}`] }, ...children);
const wide = [-600, -320, 2100, 1300];

/**
 * createScene({title, fourColours, date}) -> { el, phase, parts, layers }
 * parts: pixel, colette, gaston, fan (buttons), steam, clouds, flock, glitter, star, glow.
 */
export function createScene({ title, fourColours = false, date = new Date() } = {}) {
  const phase = phaseAt(date);
  const P = paletteOf(phase);
  const night = phase === 'night';
  const button = (cls, box, html) => put(cls, box, html, 'button', { type: 'button' });
  const parts = {
    clouds: [put('mn-cloud', [196, 10, 124, 61], cloudSvg(P)), put('mn-cloud', [770, 196, 92, 46], cloudSvg(P)), put('mn-cloud', [-60, 70, 110, 54], cloudSvg(P))],
    flock: put('mn-flock', [-140, 30, 110, 50], flockSvg(P)),
    star: night ? put('mn-star', [180, 0, 120, 3], '') : null,
    glitter: night ? put('mn-glitter', [675, 100, 200, 560], glitterSvg()) : null,
    colette: button('mn-colette mn-who', [601, 510, 196, 184], coletteSvg('idle')),
    pixel: button('mn-pixel mn-who', [122, 552, 142, 170], mouseFull('wave')),
    gaston: button('mn-gaston mn-who', [14, 748, 160, 143], gastonSvg()),
    steam: put('mn-steam', [540, 616, 36, 54], steamSvg()),
    fan: button('mn-fan', [205, 752, 450, 148], ''),
  };
  clear(parts.fan).append(...fanCards(fourColours));
  const layers = {
    far: layer('far', put('', wide, farSvg(P)), parts.glitter, parts.star, parts.clouds, parts.flock),
    cafe: layer('cafe', put('', wide, cafeSvg(P, title))),
    terrace: layer('terrace', put('', [-60, 100, 900, 700], furnitureSvg(P)), parts.colette,
      put('', [80, 655, 700, 330], tableSvg(P)), trickOnTable(fourColours), parts.steam, parts.pixel,
      P.lamps ? [put('mn-glow', [-172, 38, 400, 400], glowSvg()), put('mn-glow mn-glow-ground', [-222, 690, 500, 170], glowSvg())] : null),
    street: layer('street', parts.gaston),
    hand: layer('hand', parts.fan),
  };
  const el = h('div', { class: ['mn-scene', `mn-${phase}`] },
    h('div', { class: 'mn-sky', html: skySvg(P) }),
    h('div', { class: 'mn-street' }, h('div', { class: 'mn-stage' }, Object.values(layers))),
    h('div', { class: 'mn-wall', html: wallSvg(P) }));
  return { el, phase, parts, layers };
}
