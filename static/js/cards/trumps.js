// trumps.js — art of the 21 trumps and of the Excuse, drawn in a 160 × 236 box (origin 0,0).
// The caller clips to that box and draws the numerals and the frame. No ids, no text inside,
// so the same fragment can appear several times in a page.
import { MORNING } from './trumps-morning.js';
import { NOON } from './trumps-noon.js';
import { EVENING } from './trumps-evening.js';
import { STATUES } from './trumps-statues.js';
import { excuse } from './trumps-excuse.js';

const SCENES = { ...MORNING, ...NOON, ...EVENING, ...STATUES };
const cache = new Map();

const once = (key, draw) => {
  if (!cache.has(key)) cache.set(key, draw());
  return cache.get(key);
};

/** Picture of trump n (1 to 21), as an SVG fragment; '' for any other number. */
export function trumpArt(n) {
  return SCENES[n] ? once(n, SCENES[n]) : '';
}

/** Picture of the Excuse: Pixel, whose mouse ran out of battery. */
export function excuseArt() {
  return once('EX', excuse);
}
