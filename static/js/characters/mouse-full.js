// Full-body Pixel for the menu, the lessons and the coach bubble (viewBox 0 0 200 240).
import { INK, WHITE, GOLD, RED, circle, oval, shape, line, group, drop, sparkle } from './parts.js';
import { FUR, PINK, BELLY, mouseFace } from './pixel.js';

const SHADE = '#8D9AB3';

// Each pose: mood of the face, and for each arm [elbowX, elbowY, handX, handY].
const POSES = {
  wave: { mood: 'happy', left: [58, 164, 62, 186], right: [170, 148, 172, 108] },
  point: { mood: 'idle', left: [56, 160, 72, 170], right: [150, 154, 174, 138] },
  think: { mood: 'thinking', left: [60, 184, 118, 170], right: [166, 170, 120, 117] },
  cheer: { mood: 'happy', left: [32, 140, 26, 96], right: [168, 140, 174, 96] },
  oops: { mood: 'sad', left: [50, 166, 40, 150], right: [186, 100, 150, 48] },
  teach: { mood: 'idle', left: [46, 154, 46, 174], right: [152, 170, 166, 148] },
};

export const mousePoses = Object.freeze(Object.keys(POSES));

function arm(side, [ex, ey, hx, hy]) {
  const sx = side < 0 ? 76 : 124;
  const path = `M${sx} 140 Q${ex} ${ey} ${hx} ${hy}`;
  return group(`ch-arm ch-arm-${side < 0 ? 'left' : 'right'}`,
    line(path, SHADE, 17) + line(path, FUR, 13) + circle(hx, hy, 9.5, PINK, ` stroke="${SHADE}" stroke-width="1.5"`));
}

// The tail is a cable ending in a USB plug: the mouse whose battery died.
function tail() {
  const cord = 'M118 196 C150 214 184 210 182 186 C181 174 170 172 166 180';
  return group('ch-tail', line(cord, '#D86F87', 6) + line(cord, PINK, 3.5)
    + '<g transform="rotate(-38 162 186)">'
    + shape('M155 178 h15 v13 h-15Z', INK) + shape('M157 191 h11 v10 h-11Z', '#C9D4DC', ` stroke="${INK}" stroke-width="1.5"`)
    + shape('M159 195 h2.5 v3 h-2.5Z M164 195 h2.5 v3 h-2.5Z', INK) + '</g>');
}

function body() {
  const feet = oval(79, 221, 19, 10, PINK) + oval(121, 221, 19, 10, PINK)
    + line('M70 222 v6 M79 223 v7 M130 222 v6 M121 223 v7', '#D86F87', 2);
  const trunk = shape('M100 118 C132 118 142 160 140 186 C138 214 122 222 100 222 C78 222 62 214 60 186 C58 160 68 118 100 118Z', FUR)
    + oval(100, 180, 27, 33, BELLY);
  return feet + trunk;
}

function kerchief() {
  return shape('M70 128 Q100 146 130 128 L124 140 L100 164 L78 141Z', RED)
    + circle(92, 142, 2.4, WHITE) + circle(107, 149, 2.4, WHITE) + circle(113, 138, 2.4, WHITE);
}

// A little empty battery badge, a wink at the 2011 Excuse card.
function badge() {
  return '<g transform="rotate(-8 100 188)">'
    + shape('M87 181 h23 v13 h-23Z', WHITE, ` stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"`)
    + shape('M111 184.5 h3.5 v6 h-3.5Z', INK) + shape('M90 184 h4 v7 h-4Z', RED) + '</g>';
}

function extras(pose) {
  if (pose === 'wave') return line('M182 92 Q190 102 188 114 M187 82 Q197 96 195 116', GOLD, 4);
  if (pose === 'point') return line('M178 134 L191 124', SHADE, 10) + line('M178 134 L191 124', PINK, 7) + line('M189 112 L190 104 M193 134 L199 136 M186 147 L190 154', GOLD, 4);
  if (pose === 'cheer') {
    return group('ch-sparkles', sparkle(20, 60, 13, GOLD) + sparkle(181, 56, 11, GOLD) + sparkle(100, 13, 10, GOLD)
      + sparkle(14, 140, 7, RED) + sparkle(188, 146, 8, RED));
  }
  if (pose === 'oops') return group('ch-drop', drop(178, 84, 1.5) + drop(188, 116, 0.9));
  if (pose === 'think') {
    const rim = ` stroke="${INK}" stroke-width="2"`;
    return group('ch-dots', circle(166, 68, 4, WHITE, rim) + circle(176, 52, 6, WHITE, rim) + circle(173, 24, 17, WHITE, rim)
      + line('M167 19 Q168 12 175 13 Q182 15 178 21 Q173 24 173 28', INK, 3.6) + circle(173, 35, 2.4, INK));
  }
  return '';
}

// Held in front of the body for the teaching pose: a card and a pointer.
function lesson() {
  const card = '<g transform="rotate(-9 34 170)">'
    + shape('M14 138 h40 v66 h-40Z', WHITE, ` stroke="${INK}" stroke-width="2.6" stroke-linejoin="round"`)
    + shape('M34 154 C44 165 50 171 44 177 C41 180 36 178 35 176 L38 186 L30 186 L33 176 C32 178 27 180 24 177 C18 171 24 165 34 154Z', INK)
    + line('M19 144 v8 M49 190 v8', INK, 2.4) + '</g>';
  return card + line('M160 160 L190 92', '#8A4B2F', 4.5) + circle(190, 92, 4, RED);
}

function headGroup(mood) {
  const tilt = mood === 'thinking' ? ' rotate(-7 60 90)' : mood === 'sad' ? ' rotate(5 60 90)' : '';
  return `<g transform="translate(100 82) scale(1.2) translate(-60 -68)"><g class="ch-head" transform="${tilt.trim()}">${mouseFace(mood)}</g></g>`;
}

/** Full-body mascot. Unknown poses fall back to 'wave'. */
export function mouseFull(pose = 'wave') {
  const key = Object.hasOwn(POSES, pose) ? pose : 'wave';
  const { mood, left, right } = POSES[key];
  // Hands near the face are drawn after the head, the others tuck under it.
  const frontRight = key === 'think' || key === 'oops';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 240" class="ch ch-mouse-full ch-pose-${key}" aria-hidden="true" focusable="false">`
    + oval(100, 229, 56, 7, INK, ' opacity=".18"')
    + tail() + body() + badge() + kerchief()
    + (frontRight ? '' : arm(1, right))
    + (key === 'cheer' ? arm(-1, left) : '')
    + headGroup(mood)
    + (key === 'cheer' ? '' : arm(-1, left))
    + (frontRight ? arm(1, right) : '')
    + (key === 'teach' ? lesson() + arm(-1, left) + circle(166, 148, 9.5, PINK) : '')
    + extras(key)
    + '</svg>';
}
