// Hector, an old crow of the Institut, never without his monocle.
import { INK, WHITE, circle, shape, line, group, bust, head, eyes, brows } from './parts.js';
import { beak } from './beak.js';

const PLUME = '#232A45';
const SHEEN = '#3D4A7A';

function chest() {
  return bust(PLUME)
    + shape('M42 89 L60 116 L78 89 L70 87 L60 98 L50 87Z', WHITE)
    + line('M24 106 Q34 108 38 122 M96 106 Q86 108 82 122', SHEEN, 3);
}

function tuft(mood) {
  const angle = { idle: 0, happy: -8, sad: 48, thinking: 14 }[mood];
  return group('ch-ears', `<g transform="rotate(${angle} 60 30)">${
    shape('M52 31 C46 20 38 17 32 19 C42 9 56 14 59 24 C58 12 66 4 78 6 C68 11 66 20 68 31Z', PLUME)}</g>`);
}

function monocle(mood) {
  const slip = mood === 'sad' ? 'translate(1 4)' : '';
  return group('ch-monocle',
    circle(75, 52, 13.5, 'none', ' stroke="#FFC53D" stroke-width="3.2"')
    + line('M86 60 Q96 74 88 94', '#FFC53D', 1.8)
    + line('M68 45 Q71 42 75 41.5', WHITE, 2), slip);
}

export default {
  bg: '#B9C8D0',
  spark: '#FFC53D',
  draw(mood) {
    const face = tuft(mood)
      + shape('M26 58 C26 36 40 26 60 26 C80 26 94 36 94 58 C94 74 92 80 98 88 C84 86 78 94 60 94 C42 94 36 86 22 88 C28 80 26 74 26 58Z', PLUME)
      + line('M34 46 Q38 34 52 31', SHEEN, 3)
      + eyes(mood, 60, 52, 15, { r: 9, iris: mood === 'sad' ? null : '#E8B33A', lid: PLUME, edge: '#8E98B4', stroke: WHITE })
      + beak(mood, { y: 63, w: 13.5, h: 23, top: '#8E98B4', low: '#697391' })
      + monocle(mood)
      + brows(mood, 60, 37, 15, '#C4CCE0', 3.6, 7);
    return chest() + head(mood, face);
  },
};
