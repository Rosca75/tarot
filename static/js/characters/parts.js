// Shared drawing kit for the portraits and the mascot: flat shapes, moods, small props.

export const INK = '#1B2A4A';
export const WHITE = '#F4F8FA';
export const RED = '#D93A2B';
export const GOLD = '#FFC53D';

export const circle = (cx, cy, r, fill, extra = '') =>
  `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}"${extra}/>`;
export const oval = (cx, cy, rx, ry, fill, extra = '') =>
  `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${fill}"${extra}/>`;
export const shape = (d, fill, extra = '') => `<path d="${d}" fill="${fill}"${extra}/>`;
export const line = (d, stroke, width = 3, extra = '') =>
  `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"${extra}/>`;
export const group = (cls, body, transform = '') =>
  `<g class="${cls}"${transform ? ` transform="${transform}"` : ''}>${body}</g>`;

/** Draws `body` for x < 60 and its mirror image; `side` is -1 (left) then 1 (right). */
export const mirrored = (body, axis = 60) => body + `<g transform="translate(${axis * 2} 0) scale(-1 1)">${body}</g>`;

function openEye(x, y, r, mood, o) {
  const look = mood === 'thinking' ? [r * 0.34, -r * 0.38] : mood === 'sad' ? [0, r * 0.28] : [0, r * 0.06];
  const px = x + look[0];
  const py = y + look[1];
  const pupil = o.pupil || INK;
  return oval(x, y, r, r * 1.08, o.white || WHITE)
    + (o.iris ? circle(px, py, r * 0.74, o.iris) : '')
    + oval(px, py, r * (o.slit ? 0.3 : 0.6), r * (o.slit ? 0.66 : 0.64), pupil)
    + circle(px + r * 0.22, py - r * 0.26, r * 0.2, WHITE);
}

// Heavy upper lid of a sad eye: lower on the outer side, so the gaze droops.
function sadLid(x, y, r, side, lid, edge = INK) {
  const outer = x + side * (r + 1.2);
  const inner = x - side * (r + 1.2);
  return shape(`M${inner} ${y - r - 2} L${outer} ${y - r - 2} L${outer} ${y + r * 0.12} L${inner} ${y - r * 0.6}Z`, lid)
    + line(`M${inner + side * 1.4} ${y - r * 0.56} L${outer - side * 1.4} ${y + r * 0.08}`, edge, 1.8);
}

/**
 * Pair of eyes centred on (cx, y), `gap` apart from the centre.
 * o: {r, lid (skin colour), edge (lid line), stroke (colour of closed eyes), white, iris, pupil, slit}
 */
export function eyes(mood, cx, y, gap, o) {
  const r = o.r || 7.5;
  const parts = [-1, 1].map((side) => {
    const x = cx + side * gap;
    if (mood === 'happy') {
      return line(`M${x - r} ${y + 2.5} Q${x} ${y - r - 1.5} ${x + r} ${y + 2.5}`, o.stroke || INK, 4);
    }
    return openEye(x, y, r, mood, o) + (mood === 'sad' ? sadLid(x, y, r, side, o.lid, o.edge) : '');
  });
  return group('ch-eyes', parts.join(''));
}

/** Thick eyebrows: the strongest mood cue at small sizes. */
export function brows(mood, cx, y, gap, color = INK, width = 3.6, len = 7) {
  const shapes = {
    idle: [[0, 0, -2], [0, 0, -2]],
    happy: [[-2, -3, -4], [-3, -2, -4]],
    sad: [[2, -5, 0], [-5, 2, 0]],
    thinking: [[2, 1, 0], [-6, -5, -3]],
  }[mood];
  const paths = [-1, 1].map((side, i) => {
    const x = cx + side * gap;
    const [left, right, bend] = shapes[i];
    return line(`M${x - len} ${y + left} Q${x} ${y + (left + right) / 2 + bend} ${x + len} ${y + right}`, color, width);
  });
  return group('ch-brows', paths.join(''));
}

/** Mammal mouth centred on (x, y), half-width w. */
export function mouth(mood, x, y, w = 10, color = INK) {
  if (mood === 'happy') {
    return shape(`M${x - w - 2} ${y - 3} Q${x} ${y + 1} ${x + w + 2} ${y - 3} Q${x + w - 1} ${y + w + 3} ${x} ${y + w + 3} Q${x - w + 1} ${y + w + 3} ${x - w - 2} ${y - 3}Z`, '#5A1726')
      + shape(`M${x - w * 0.6} ${y + w * 0.85} Q${x} ${y + w * 0.25} ${x + w * 0.6} ${y + w * 0.85} Q${x} ${y + w + 5} ${x - w * 0.6} ${y + w * 0.85}Z`, '#F2788A');
  }
  if (mood === 'sad') return line(`M${x - w * 0.85} ${y + 7} Q${x} ${y - 4} ${x + w * 0.85} ${y + 7}`, color, 3.2);
  if (mood === 'thinking') return line(`M${x - 2} ${y + 4} Q${x + w * 0.4} ${y + 1} ${x + w} ${y}`, color, 3.2);
  return line(`M${x - w} ${y} Q${x} ${y + 8} ${x + w} ${y}`, color, 3);
}

const star = (x, y, r, fill) =>
  shape(`M${x} ${y - r} Q${x + r * 0.18} ${y - r * 0.18} ${x + r} ${y} Q${x + r * 0.18} ${y + r * 0.18} ${x} ${y + r} Q${x - r * 0.18} ${y + r * 0.18} ${x - r} ${y} Q${x - r * 0.18} ${y - r * 0.18} ${x} ${y - r}Z`, fill);

export const drop = (x, y, s = 1) =>
  shape(`M${x} ${y - 9 * s} Q${x + 7 * s} ${y} ${x + 5.6 * s} ${y + 3 * s} A${6 * s} ${6 * s} 0 0 1 ${x - 5.6 * s} ${y + 3 * s} Q${x - 7 * s} ${y} ${x} ${y - 9 * s}Z`,
    '#7FD0F5', ` stroke="${INK}" stroke-width="1.4"`)
  + circle(x - 2 * s, y + 1.5 * s, 1.6 * s, WHITE);

export const sparkle = star;

/** Small overlay props of each mood, placed inside the circular crop. */
export function moodProps(mood, spark = WHITE) {
  if (mood === 'happy') {
    return group('ch-prop ch-sparkles', star(18, 33, 10, spark) + star(103, 42, 8, spark) + star(96, 20, 5, spark));
  }
  if (mood === 'sad') return group('ch-prop ch-drop', drop(101, 50, 1.25));
  if (mood === 'thinking') {
    const rim = ` stroke="${INK}" stroke-width="1.6"`;
    return group('ch-prop ch-dots',
      circle(92, 39, 3, WHITE, rim) + circle(97, 31, 4.2, WHITE, rim) + circle(89, 20, 9, WHITE, rim)
      + line('M85.5 17.5 Q86 13.5 90 14.5 Q94 16 91 19.5 Q89 21 89 22.5', INK, 2.2) + circle(89, 26, 1.4, INK));
  }
  return '';
}

/** Shoulders shared by the busts. */
export const bust = (fill) => shape('M14 122 C16 98 36 86 60 86 C84 86 104 98 106 122Z', fill);

/** Head pose: thinking tilts it, sadness lets it sink. */
export function head(mood, body) {
  const pose = { idle: '', happy: 'translate(0 -1.5)', sad: 'translate(0 3.5) rotate(3 60 90)', thinking: 'rotate(-7 60 88)' };
  return group('ch-head', body, pose[mood]);
}
