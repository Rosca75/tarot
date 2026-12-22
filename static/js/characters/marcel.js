// Marcel, French bulldog and café waiter: white shirt, black waistcoat, bow tie.
import { INK, WHITE, circle, oval, shape, line, group, bust, head, eyes, brows, mouth, mirrored } from './parts.js';

const FUR = '#E0B084';
const DARK = '#6B4532';

function waistcoat() {
  return bust(WHITE)
    + shape('M14 122 C16 100 30 90 44 88 L60 118 L76 88 C90 90 104 100 106 122Z', INK)
    + circle(60, 115, 2.2, '#FFC53D')
    + shape('M60 97 L46 89 L46 106Z M60 97 L74 89 L74 106Z', '#D93A2B') + circle(60, 97.5, 4, '#A82418');
}

function ears(mood) {
  const angle = { idle: 0, happy: 6, sad: -42, thinking: -2 }[mood];
  const ear = shape('M26 50 C12 34 12 10 22 9 C33 8 46 22 49 34Z', FUR)
    + shape('M27 41 C19 30 18 17 23 16 C29 16 38 25 41 33Z', '#E99A9A');
  const right = mood === 'thinking' ? -20 : angle;
  return group('ch-ears',
    `<g transform="rotate(${angle} 36 40)">${ear}</g>`
    + `<g transform="translate(120 0) scale(-1 1)"><g transform="rotate(${right} 36 40)">${ear}</g></g>`);
}

export default {
  bg: '#1F6B4A',
  spark: '#FFC53D',
  draw(mood) {
    const skull = shape('M23 56 C23 34 39 27 60 27 C81 27 97 34 97 56 C102 74 96 92 80 91 Q70 96 60 94 Q50 96 40 91 C24 92 18 74 23 56Z', FUR);
    const patch = shape('M60 28 C55 42 56 52 50 60 C42 70 36 76 38 86 Q48 94 60 92 Q72 94 82 86 C84 76 78 70 70 60 C64 52 65 42 60 28Z', WHITE);
    const eyePatch = oval(43, 52, 13, 14, DARK, ' transform="rotate(20 43 52)"');
    const jowls = mirrored(shape('M60 68 C52 64 40 68 38 78 C37 88 52 90 60 80Z', '#F7DCC4'))
      + mirrored(circle(46, 75, 1.1, DARK) + circle(50, 79, 1.1, DARK));
    const fang = mood === 'idle' || mood === 'thinking' ? shape('M67 82 L70 75 L73 81Z', WHITE, ` stroke="${INK}" stroke-width="1"`) : '';
    const face = ears(mood) + skull + patch + eyePatch
      + eyes(mood, 60, 53, 17, { r: 8, lid: FUR, stroke: mood === 'happy' ? INK : DARK })
      + (mood === 'happy' ? line('M35 55 Q43 44 51 55', WHITE, 4) : '')
      + jowls + brows(mood, 60, 39, 17, INK, 3.8, 7)
      + shape('M50 62 Q60 57 70 62 Q68 71 60 72 Q52 71 50 62Z', INK) + oval(56, 63, 3, 1.6, '#6C7A99')
      + line('M60 72 L60 76', INK, 2.4)
      + mouth(mood, 60, mood === 'happy' ? 81 : 80, 9) + fang;
    return waistcoat() + head(mood, face);
  },
};
