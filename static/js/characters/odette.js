// Odette, a frog from the Luxembourg pond: a flower by the eye and a string of pearls.
import { INK, WHITE, circle, oval, shape, line, group, bust, head, eyes, brows, mouth } from './parts.js';

const SKIN = '#62B33F';
const BELLY = '#D6EC8C';

function collar() {
  const pearls = [[38, 93], [44, 99], [52, 103], [60, 104.5], [68, 103], [76, 99], [82, 93]]
    .map(([x, y]) => circle(x, y, 4.2, WHITE, ` stroke="${INK}" stroke-width="1"`)).join('');
  return bust('#17408B') + shape('M36 89 Q60 118 84 89 Q60 80 36 89Z', BELLY) + pearls;
}

function flower(mood) {
  const petals = [0, 72, 144, 216, 288]
    .map((a) => oval(93, 17, 5.5, 8, '#FF8FB1', ` transform="rotate(${a} 93 25)"`)).join('');
  const droop = mood === 'sad' ? 'rotate(35 84 36)' : '';
  return group('ch-flower', petals + circle(93, 25, 5, '#FFC53D'), droop);
}

export default {
  bg: '#F6C4CC',
  spark: WHITE,
  draw(mood) {
    const sink = mood === 'sad' ? 5 : 0;
    const domes = group('ch-ears', circle(40, 39 + sink, 17, SKIN) + circle(80, 39 + sink, 17, SKIN));
    const skull = shape('M18 66 C18 46 36 40 60 40 C84 40 102 46 102 66 C102 84 84 93 60 93 C36 93 18 84 18 66Z', SKIN);
    const chin = shape('M27 77 Q60 87 93 77 C86 89 74 93 60 93 C46 93 34 89 27 77Z', BELLY);
    const cheeks = oval(30, 70, 7, 5, '#F2788A', ' opacity=".75"') + oval(90, 70, 7, 5, '#F2788A', ' opacity=".75"');
    const face = domes + skull + chin + cheeks
      + eyes(mood, 60, 39 + sink, 20, { r: 11, lid: SKIN })
      + brows(mood, 60, 22 + sink, 20, INK, 3.4, 7)
      + circle(55, 58, 1.8, INK) + circle(65, 58, 1.8, INK)
      + mouth(mood, 60, mood === 'happy' ? 69 : 71, mood === 'idle' ? 19 : 15)
      + flower(mood);
    return collar() + head(mood, face);
  },
};
