// Simone, a bookish hedgehog with round red glasses.
import { INK, WHITE, circle, oval, shape, line, group, bust, head, eyes, brows, mouth } from './parts.js';

const SPINE = '#6B452F';
const TIP = '#A9764C';
const FACE = '#F6D9B4';

// Jagged halo of spines around (60, 56).
function spines(radius, inner, count, fill, turn) {
  const points = [];
  for (let i = 0; i <= count * 2; i += 1) {
    const a = Math.PI * (0.72 + (1.56 * i) / (count * 2)) + turn;
    const r = i % 2 ? radius : inner;
    points.push(`${(60 + Math.cos(a) * r).toFixed(1)} ${(58 + Math.sin(a) * r).toFixed(1)}`);
  }
  return shape(`M${points.join(' L')} L96 96 Q60 108 24 96Z`, fill, ` stroke="${fill}" stroke-width="3" stroke-linejoin="round"`);
}

function glasses() {
  return line('M33 56 a12 12 0 1 0 24 0 a12 12 0 1 0 -24 0 M63 56 a12 12 0 1 0 24 0 a12 12 0 1 0 -24 0 M57 53 Q60 50 63 53 M33 54 L27 51 M87 54 L93 51', '#C62A1D', 2.8);
}

export default {
  bg: '#8FC9CB',
  spark: WHITE,
  draw(mood) {
    const big = mood === 'sad' ? 47 : mood === 'happy' ? 55 : 52;
    const halo = group('ch-spines', spines(big, big - 11, 13, SPINE, 0) + spines(big - 10, big - 19, 11, TIP, 0.04));
    const ears = group('ch-ears', circle(32, 43, 7, FACE) + circle(32, 43, 3.5, '#E99A9A')
      + circle(88, 43, 7, FACE) + circle(88, 43, 3.5, '#E99A9A'));
    const skull = shape('M29 62 C29 42 44 34 60 41 C76 34 91 42 91 62 C91 76 76 84 68 91 Q60 97 52 91 C44 84 29 76 29 62Z', FACE);
    const blush = oval(37, 74, 6, 4, '#F2788A', ' opacity=".6"') + oval(83, 74, 6, 4, '#F2788A', ' opacity=".6"');
    const face = halo + ears + skull + blush
      + eyes(mood, 60, 56, 15, { r: 7.5, lid: FACE })
      + glasses()
      + brows(mood, 60, 40, 15, '#4A2D1C', 3.6, 7)
      + oval(60, 70.5, 6, 5, INK) + circle(58, 69, 1.6, WHITE)
      + mouth(mood, 60, mood === 'happy' ? 80 : 81, 8);
    const cardigan = bust('#E0A21C') + shape('M46 88 L60 106 L74 88Z', WHITE) + circle(60, 113, 2.6, SPINE);
    return cardigan + head(mood, face);
  },
};
