// Colette, a black cat from Montmartre, in a sailor-striped top.
import { INK, WHITE, circle, oval, shape, line, group, bust, head, eyes, brows, mouth, mirrored } from './parts.js';

const FUR = '#252B3F';
const INNER = '#F2919F';

function top() {
  const stripes = [97, 106, 115].map((y) => `<path d="M10 ${y} Q60 ${y + 7} 110 ${y}" stroke="${INK}" stroke-width="4.5" fill="none"/>`).join('');
  return group('ch-tail', line('M94 112 C116 104 112 84 104 76 C100 71 104 64 110 66', FUR, 9))
    + bust(WHITE) + stripes
    + shape('M44 87 Q60 102 76 87 Q60 82 44 87Z', FUR);
}

function ears(mood) {
  const angle = { idle: 0, happy: 3, sad: -34, thinking: 0 }[mood];
  const ear = shape('M28 52 L25 12 Q27 8 31 11 L55 30Z', FUR) + shape('M32 41 L30 18 L48 32Z', INNER);
  const right = mood === 'thinking' ? -18 : angle;
  return group('ch-ears',
    `<g transform="rotate(${angle} 40 42)">${ear}</g>`
    + `<g transform="translate(120 0) scale(-1 1)"><g transform="rotate(${right} 40 42)">${ear}</g></g>`);
}

export default {
  bg: '#D93A2B',
  spark: '#FFC53D',
  draw(mood) {
    const skull = shape('M24 59 C24 37 40 27 60 27 C80 27 96 37 96 59 L103 72 L91 73 C85 86 73 92 60 92 C47 92 35 86 29 73 L17 72Z', FUR);
    const muzzle = shape('M60 62 C66 62 68 66 74 66 C83 68 82 81 72 86 C66 89 54 89 48 86 C38 81 37 68 46 66 C52 66 54 62 60 62Z', WHITE);
    const whiskers = mirrored(line('M37 71 L16 65 M37 77 L17 79', WHITE, 1.6));
    const face = ears(mood) + skull + muzzle + whiskers
      + eyes(mood, 60, 52, 15, { r: 9.5, white: '#CFE85A', slit: mood !== 'sad', lid: FUR, edge: '#8E99BD', stroke: '#CFE85A' })
      + brows(mood, 60, 38, 15, '#8E99BD', 3, 6.5)
      + shape('M54.5 66 Q60 63.5 65.5 66 Q62 72 60 72 Q58 72 54.5 66Z', INNER)
      + line('M60 72 L60 75', INK, 2)
      + mouth(mood, 60, 75.5, 8);
    return top() + head(mood, face);
  },
};
