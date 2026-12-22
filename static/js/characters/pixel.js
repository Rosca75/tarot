// Pixel the mouse (bust): mascot and coach, red neckerchief.
import { INK, WHITE, circle, oval, shape, line, group, bust, head, eyes, brows, mouth, mirrored } from './parts.js';

export const FUR = '#AEB9CC';
export const PINK = '#F59DAE';
export const BELLY = '#F4F8FA';

/** One round ear centred on (x, y). */
export const mouseEar = (x, y, r) => circle(x, y, r, FUR) + circle(x, y, r * 0.66, PINK);

/** Mouse face on a head centred on (60, 62); shared with the full-body mascot. */
export function mouseFace(mood, earPose = 0) {
  const sink = { idle: 0, happy: -2, sad: 12, thinking: 0 }[mood] + earPose;
  const spread = mood === 'sad' ? 5 : 0;
  const right = mood === 'thinking' ? 6 : 0;
  const ears = group('ch-ears', mouseEar(29 - spread, 34 + sink, 21) + mouseEar(91 + spread, 34 + sink + right, 21));
  const skull = shape('M27 62 C27 42 42 31 60 31 C78 31 93 42 93 62 C93 77 78 86 68 92 Q60 96 52 92 C42 86 27 77 27 62Z', FUR);
  const tooth = mood === 'happy' ? shape('M55 77 L65 77 L65 82 L55 82Z', WHITE) + line('M60 77 L60 82', INK, 1)
    : mood === 'idle' ? shape('M56 81 L64 81 L64 86 L56 86Z', WHITE, ` stroke="${INK}" stroke-width="1"`) + line('M60 82 L60 86', INK, 1) : '';
  return ears + skull
    + line('M57 32 Q56 23 62 20 M61 32 Q63 26 68 25', FUR, 3)
    + oval(60, 77, 17, 13, BELLY)
    + oval(38, 71, 5.5, 3.6, PINK) + oval(82, 71, 5.5, 3.6, PINK)
    + mirrored(line('M40 75 L22 72 M41 80 L25 84', INK, 1.3))
    + eyes(mood, 60, 55, 13.5, { r: 8.5, lid: FUR })
    + brows(mood, 60, 41, 13.5, INK, 3.4, 6.5)
    + oval(60, 69, 6, 4.8, '#E5627C') + circle(58, 67.5, 1.5, WHITE)
    + mouth(mood, 60, mood === 'happy' ? 78 : 77, 8)
    + tooth;
}

export default {
  bg: '#1B2A4A',
  spark: '#FFC53D',
  draw(mood) {
    const chest = bust(FUR) + oval(60, 114, 20, 16, BELLY);
    const kerchief = shape('M38 90 Q60 101 82 90 L78 98 L60 116 L44 99Z', '#D93A2B')
      + circle(54, 100, 1.8, WHITE) + circle(64, 104, 1.8, WHITE) + circle(68, 97, 1.8, WHITE);
    return chest + kerchief + head(mood, mouseFace(mood));
  },
};
