// Portraits of the players and the full-body mascot, as SVG strings.
import gaston from './gaston.js';
import colette from './colette.js';
import marcel from './marcel.js';
import odette from './odette.js';
import lucien from './lucien.js';
import simone from './simone.js';
import hector from './hector.js';
import fleur from './fleur.js';
import you from './you.js';
import pixel from './pixel.js';
import { circle, moodProps } from './parts.js';

export { mouseFull, mousePoses } from './mouse-full.js';

const ART = { gaston, colette, marcel, odette, lucien, simone, hector, fleur, you, mouse: pixel };

/** The computer opponents ('you' and 'mouse' are not among them). */
export const characterIds = Object.freeze(['gaston', 'colette', 'marcel', 'odette', 'lucien', 'simone', 'hector', 'fleur']);

/** Proper names, identical in every language. 'you' has none: show the player's name. */
export const characterNames = Object.freeze({
  gaston: 'Gaston', colette: 'Colette', marcel: 'Marcel', odette: 'Odette',
  lucien: 'Lucien', simone: 'Simone', hector: 'Hector', fleur: 'Fleur', mouse: 'Pixel',
});

export const moods = Object.freeze(['idle', 'happy', 'sad', 'thinking']);

let serial = 0;

/**
 * Bust portrait, self-clipped to a circle. Unknown ids draw 'you', unknown moods 'idle'.
 */
export function characterSvg(id, mood = 'idle') {
  const key = Object.hasOwn(ART, id) ? id : 'you';
  const feeling = moods.includes(mood) ? mood : 'idle';
  const art = ART[key];
  serial += 1;
  const clip = `ch-clip-${serial}`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" class="ch ch-${key} ch-mood-${feeling}" aria-hidden="true" focusable="false">`
    + `<defs><clipPath id="${clip}">${circle(60, 60, 60, '#000')}</clipPath></defs>`
    + `<g clip-path="url(#${clip})"><rect width="120" height="120" fill="${art.bg}"/>`
    + circle(60, 58, 47, '#fff', ' opacity=".16"')
    + art.draw(feeling)
    + moodProps(feeling, art.spark)
    + '</g></svg>';
}
