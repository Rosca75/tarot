// The human player: a friendly bear cub with a navy beret and a yellow scarf.
import { INK, WHITE, circle, oval, shape, line, group, bust, head, eyes, brows, mouth } from './parts.js';

const FUR = '#B9773F';
const MUZZLE = '#F3D3A6';

function scarf() {
  return shape('M32 88 Q60 104 88 88 L92 100 Q60 119 28 100Z', '#FFC53D')
    + shape('M36 103 L50 108 L45 122 L30 122Z', '#FFC53D')
    + line('M31 96 Q60 111 89 96 M34 114 L46 117', '#D9961C', 2.2);
}

function ears(mood) {
  const sink = { idle: 0, happy: -1, sad: 8, thinking: 0 }[mood];
  const spread = mood === 'sad' ? 4 : 0;
  const one = (x) => circle(x, 36 + sink, 13, FUR) + circle(x, 36 + sink, 7, '#E7A77D');
  return group('ch-ears', one(30 - spread) + one(90 + spread));
}

function beret() {
  return shape('M29 33 C26 14 54 6 74 11 C94 15 101 30 90 36 C74 27 48 27 29 33Z', '#17408B')
    + line('M32 32 C50 26 72 26 89 35', INK, 4) + line('M66 11 L69 4', INK, 4);
}

export default {
  bg: '#62B4DC',
  spark: WHITE,
  draw(mood) {
    const skull = shape('M25 60 C25 38 40 28 60 28 C80 28 95 38 95 60 C95 82 80 94 60 94 C40 94 25 82 25 60Z', FUR);
    const face = ears(mood) + skull
      + oval(60, 76, 21, 16.5, MUZZLE)
      + oval(36, 68, 5.5, 3.6, '#F2788A', ' opacity=".65"') + oval(84, 68, 5.5, 3.6, '#F2788A', ' opacity=".65"')
      + eyes(mood, 60, 53, 14, { r: 7.8, lid: FUR })
      + brows(mood, 60, 40, 14, '#4E2A10', 3.8, 6.5)
      + shape('M52 66 Q60 61 68 66 Q65 73 60 73 Q55 73 52 66Z', INK) + circle(57, 66.5, 1.5, WHITE)
      + line('M60 73 L60 77', INK, 2.2)
      + mouth(mood, 60, mood === 'happy' ? 79 : 78, 9)
      + beret();
    return bust('#2F6F55') + head(mood, face) + scarf();
  },
};
