// Fleur, an apricot poodle with a ribbon and pearl earrings.
import { INK, WHITE, circle, oval, shape, line, group, bust, head, eyes, brows, mouth } from './parts.js';

const CURL = '#FBE0C6';
const SKIN = '#F5C9A2';

const puff = (list, fill) => list.map(([x, y, r]) => circle(x, y, r, fill)).join('');

function ears(mood) {
  const spread = { idle: 0, happy: 14, sad: -8, thinking: 0 }[mood];
  const sink = mood === 'sad' ? 8 : 0;
  const ear = puff([[27, 52, 11], [21, 64, 12], [24, 77, 12], [30, 68, 10]], CURL);
  const one = (angle) => `<g transform="translate(0 ${sink}) rotate(${angle} 34 46)">${ear}</g>`;
  const right = mood === 'thinking' ? 14 : spread;
  return group('ch-ears', one(spread) + `<g transform="translate(120 0) scale(-1 1)">${one(right)}</g>`);
}

function ribbon() {
  return shape('M77 30 L93 20 L94 40Z M77 30 L66 18 L61 36Z', '#D93A2B', ' stroke="#D93A2B" stroke-width="3" stroke-linejoin="round"')
    + circle(77, 30, 5, '#A82418');
}

export default {
  bg: '#7A67B5',
  spark: '#FFC53D',
  draw(mood) {
    const skull = shape('M33 55 C33 36 46 32 60 32 C74 32 87 36 87 55 C87 68 80 70 76 80 Q72 93 60 93 Q48 93 44 80 C40 70 33 68 33 55Z', SKIN);
    const top = puff([[42, 30, 11], [78, 30, 11], [52, 22, 13], [68, 22, 13], [60, 30, 13], [60, 15, 11]], CURL);
    const muzzle = puff([[50, 76, 11], [70, 76, 11], [60, 80, 11]], CURL);
    const earrings = group('ch-earrings', circle(24, 90, 4.5, WHITE, ` stroke="${INK}" stroke-width="1"`)
      + circle(96, 90, 4.5, WHITE, ` stroke="${INK}" stroke-width="1"`));
    const face = ears(mood) + skull + top + muzzle + ribbon() + earrings
      + oval(39, 67, 5, 3.6, '#F2788A', ' opacity=".7"') + oval(81, 67, 5, 3.6, '#F2788A', ' opacity=".7"')
      + eyes(mood, 60, 53, 13.5, { r: 8, lid: SKIN })
      + (mood === 'sad' ? '' : line('M39 49 L35 46 M81 49 L85 46', INK, 2.2))
      + brows(mood, 60, 40, 13.5, '#8A5A3B', 3.2, 6)
      + shape('M54 67 Q60 63.5 66 67 Q64 73.5 60 73.5 Q56 73.5 54 67Z', INK) + circle(58, 67.5, 1.3, WHITE)
      + mouth(mood, 60, 79, 8);
    const coat = bust('#2F3D63') + puff([[44, 92, 9], [53, 96, 9], [67, 96, 9], [76, 92, 9], [60, 98, 9]], CURL);
    return coat + head(mood, face);
  },
};
