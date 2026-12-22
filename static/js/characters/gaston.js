// Gaston, the street-corner pigeon, under his newsboy cap.
import { INK, WHITE, circle, oval, shape, line, group, bust, head, eyes, brows } from './parts.js';
import { beak } from './beak.js';

const BODY = '#7F93B5';
const HEAD = '#9AAECB';

function chest() {
  return bust(BODY)
    + shape('M31 122 C30 106 38 96 44 90 L76 90 C82 96 90 106 89 122Z', '#1F8A68')
    + shape('M36 122 C36 112 40 106 46 101 Q60 112 74 101 C80 106 84 112 84 122Z', '#7D55B8')
    + line('M22 108 Q30 112 34 122 M98 108 Q90 112 86 122', INK, 3);
}

function cap() {
  return shape('M22 40 C20 14 46 6 66 9 C90 11 103 26 99 40 C76 31 45 31 22 40Z', '#8A4B2F')
    + shape('M24 39 C45 29 77 29 98 39 L99 43 C76 36 45 36 23 44Z', '#5E2F1C')
    + shape('M25 40 C14 39 7 43 8 48 C18 49 30 45 40 37Z', '#5E2F1C')
    + line('M62 10 Q58 20 60 30 M62 10 Q78 16 86 32', '#5E2F1C', 1.6)
    + circle(62, 9.5, 3, '#5E2F1C');
}

export default {
  bg: '#FFC53D',
  spark: WHITE,
  draw(mood) {
    const face = shape('M27 57 C27 33 41 24 60 24 C79 24 93 33 93 57 C93 82 79 94 60 94 C41 94 27 82 27 57Z', HEAD)
      + group('ch-ears', shape('M31 62 Q18 60 13 69 Q21 68 24 71 Q18 74 18 80 Q27 75 34 76Z', HEAD)
        + shape('M89 62 Q102 60 107 69 Q99 68 96 71 Q102 74 102 80 Q93 75 86 76Z', HEAD))
      + oval(36, 70, 6, 4, '#E58FA0', ' opacity=".7"') + oval(84, 70, 6, 4, '#E58FA0', ' opacity=".7"')
      + eyes(mood, 60, 54, 14, { r: 9, iris: '#F2902B', lid: HEAD })
      + beak(mood, { y: 65, w: 11.5, h: 23, top: '#3F4860', low: '#2E364B' })
      + shape('M51 66 Q52 60.5 60 63.5 Q68 60.5 69 66 Q65 70 60 67 Q55 70 51 66Z', WHITE)
      + cap() + brows(mood, 60, 42, 14, INK, 3.6, 6.5);
    return chest() + head(mood, face);
  },
};
