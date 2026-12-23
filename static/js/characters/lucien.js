// Lucien, a fox of the cabarets: black hat and long red scarf, like a Montmartre poster.
import { INK, WHITE, circle, shape, line, group, bust, head, eyes, brows, mouth } from './parts.js';

const FUR = '#F07C23';
const DEEP = '#B4500F';

function scarf() {
  return shape('M34 90 Q60 106 86 90 L90 101 Q60 120 30 101Z', '#D93A2B')
    + shape('M74 102 L88 97 L100 122 L82 122Z', '#D93A2B')
    + line('M33 97 Q60 112 87 97 M80 108 L90 122', '#9E2116', 2);
}

function ears(mood) {
  const angle = { idle: 0, happy: 4, sad: -34, thinking: 0 }[mood];
  const ear = shape('M24 58 L11 20 Q12 15 17 17 L48 36Z', FUR) + shape('M14 21 L18 34 L26 23Z', INK)
    + shape('M25 46 L18 29 L39 37Z', '#FFE3C2');
  const right = mood === 'thinking' ? -22 : angle;
  return group('ch-ears',
    `<g transform="rotate(${angle} 32 46)">${ear}</g>`
    + `<g transform="translate(120 0) scale(-1 1)"><g transform="rotate(${right} 32 46)">${ear}</g></g>`);
}

function hat() {
  return shape('M38 31 C39 12 46 8 60 11 C74 8 81 12 82 31Z', INK)
    + shape('M38 26 L82 26 L82 31 L38 31Z', '#D93A2B')
    + shape('M20 36 C32 27 88 27 100 36 C88 33 32 33 20 36Z', INK, ` stroke="${INK}" stroke-width="3" stroke-linejoin="round"`);
}

export default {
  bg: '#17408B',
  spark: '#FFC53D',
  draw(mood) {
    const skull = shape('M26 52 C30 34 44 30 60 30 C76 30 90 34 94 52 L108 68 C94 70 84 84 70 93 Q60 98 50 93 C36 84 26 70 12 68Z', FUR);
    const cheeks = shape('M13 68 C30 66 42 60 52 66 Q60 58 68 66 C78 60 90 66 107 68 C94 70 84 84 70 93 Q60 98 50 93 C36 84 26 70 13 68Z', WHITE);
    const face = ears(mood) + skull + cheeks
      + eyes(mood, 60, 51, 15, { r: 8, iris: '#B7791F', lid: FUR })
      + brows(mood, 60, 38, 15, '#6E2D08', 3.8, 7)
      + line('M55 60 Q60 64 65 60', DEEP, 1.5)
      + shape('M52.5 66 Q60 62 67.5 66 Q64 73 60 73 Q56 73 52.5 66Z', INK) + circle(57, 66.5, 1.4, WHITE)
      + line('M60 73 L60 77', INK, 2.2)
      + mouth(mood, 60, mood === 'happy' ? 79 : 78, 9)
      + hat();
    return bust('#2E3550') + head(mood, face) + scarf();
  },
};
