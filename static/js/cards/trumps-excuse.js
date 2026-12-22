// trumps-excuse.js — the Excuse: Pixel the mouse as a court jester of the computer age,
// sorry to report that "my mouse ran out of battery". No text in the picture.
import { rect, path, line, circle, oval, group, times, halo } from './trumps-kit.js';

const INK = '#1B2A4A';
const [FUR, SHADE, PINK, ROSE, WHITE] = ['#AEB9CC', '#8D9AB3', '#F59DAE', '#E5627C', '#F4F8FA'];
const [RED, REDD, BLUE, BLUED, GOLD, GOLDD] = ['#D93A2B', '#A8281E', '#2A62C4', '#17408B', '#FFC53D', '#D9962A'];

/** Harlequin backdrop with a round stage light. */
function backdrop() {
  const [a, b, c] = ['#5B4696', '#6A53A8', '#4C3A82'];
  const cols = 5;
  const [w, h] = [160 / cols, 236 / 5];
  const lozenges = times(6, (r) => times(cols + 1, (i) => path(`M${i * w} ${r * h - h / 2}L${i * w + w / 2} ${r * h}L${i * w} ${r * h + h / 2}L${i * w - w / 2} ${r * h}Z`, (r + i) % 2 ? b : c)));
  return rect(0, 0, 160, 236, a) + lozenges + halo(80, 112, [[84, '#7C64BC'], [70, '#F2A93B'], [64, '#FFD467']]) +
    path('M0 212Q80 196 160 212V236H0Z', '#33265F') + oval(80, 219, 54, 7, '#241A4A');
}

/** Pixelated pointer arrow, the emblem of the fool's kingdom. s = size of one pixel. */
function pointer(x, y, s, turn) {
  // Row by row staircase of the classic 8-bit arrow, as [outer width] and [inner width].
  const stair = (from, to, x0) => `M${x0} ${from}` + times(to - from, (i) => `H${x0 + 1 + i}V${from + 1 + i}`) + `H${x0 + 3}V${to + 1}H${x0 + 2}V${to}H${x0 + 1}V${to + 1}H${x0}Z`;
  return group(`translate(${x} ${y}) rotate(${turn}) scale(${s})`,
    path(stair(0, 8, 0) + 'M4 8H5V10H6V12H4V10H3V8Z', INK), path('M1 2H2V3H3V4H4V5H5V6H6V7H4V8H3V7H2V8H1ZM4 9H5V11H5V11H4Z', WHITE));
}

const bell = (x, y) => circle(x, y, 5.4, GOLDD) + circle(x - 0.6, y - 0.6, 4.7, GOLD) + circle(x - 2, y - 2.2, 1.4, '#FFF0B8') + line(`M${x - 3} ${y + 1.6}H${x + 3}M${x} ${y + 1.6}V${y + 4}`, INK, 1.2);

function hat() {
  return path('M46 66C38 50 26 44 14 52C10 55 9 60 11 64C18 60 24 64 30 78Z', RED) + path('M14 52C22 46 32 49 40 60C32 54 20 56 11 64C9 60 10 55 14 52Z', '#F2594A') +
    path('M114 66C122 50 134 44 146 52C150 55 151 60 149 64C142 60 136 64 130 78Z', BLUE) + path('M146 52C138 46 128 49 120 60C128 54 140 56 149 64C151 60 150 55 146 52Z', '#5186E0') +
    path('M44 74C44 46 62 30 80 12C98 30 116 46 116 74Q80 58 44 74Z', GOLD) + path('M44 74C44 46 62 30 80 12C70 32 62 48 62 66Q52 69 44 74Z', RED) + path('M116 74C116 46 98 30 80 12C90 32 98 48 98 66Q108 69 116 74Z', BLUE) + path('M80 12C90 32 98 48 98 66Q89 63.6 80 63.6Z', GOLDD) +
    path('M41 78Q80 56 119 78L117 85Q80 64 43 85Z', WHITE) + times(6, (i) => circle(50 + i * 12, [75.4, 71, 69, 69, 71, 75.4][i], 2, i % 2 ? BLUE : RED)) + bell(11, 67) + bell(149, 67) + bell(80, 11);
}

function face() {
  const ear = (x) => circle(x, 82, 19, SHADE) + circle(x, 81, 17.6, FUR) + circle(x, 82, 12, PINK);
  const eye = (x) => oval(x, 98, 9, 10, WHITE) + circle(x, 100.6, 5.6, INK) + circle(x + 2, 98, 2, WHITE) + circle(x - 2, 103, 1, WHITE);
  return ear(40) + ear(120) + path('M46 104C46 82 62 70 80 70S114 82 114 104C114 120 98 128 88 134Q80 138 72 134C62 128 46 120 46 104Z', FUR) + path('M46 104C46 82 62 70 80 70C64 76 56 88 56 104C56 118 64 127 74 135Q73 134.6 72 134C62 128 46 120 46 104Z', '#C3CCDB') +
    oval(80, 119, 18, 13.5, WHITE) + oval(56, 113, 5.6, 3.8, PINK) + oval(104, 113, 5.6, 3.8, PINK) + eye(66) + eye(94) +
    // pleading brows, lopsided sheepish grin
    line('M55 88.6Q61 82.4 70 81.6M105 88.6Q99 82.4 90 81.6', INK, 2.8) + line('M58 118L40 114M59 122.6L42 126M102 118L120 114M101 122.6L118 126', INK, 1.1) +
    oval(80, 111.6, 6.2, 4.8, ROSE) + circle(78, 110, 1.6, WHITE) + path('M65 119.4C64 116.6 67 116.4 69 117.4Q80 121.6 91 117.4C93 116.4 96 116.6 95 119.4C93.6 126.4 90 128.6 80 128.6S66.4 126.4 65 119.4Z', INK) +
    path('M67.4 119.4Q80 124.2 92.6 119.4C91.4 125 88.6 126.6 80 126.6S68.6 125 67.4 119.4Z', WHITE) + line('M71.6 121.4V125.4M75.8 122.4V126.2M80 122.8V126.4M84.2 122.4V126.2M88.4 121.4V125.4', INK, 0.9) +
    path('M118 90C122 96 124 99 121.6 102C119.6 104 116 103 115.4 100C115 97 117 94 118 90Z', '#8FD0EA');
}

function body() {
  const cord = 'M98 204C122 216 140 208 134 194C130 186 120 190 124 197';
  const foot = (x, k, c, d) => group(`translate(${x} 214) scale(${k} 1)`, path('M-8 4C-10-6 2-10 8-6C14-3 20-3 24-9C28-3 24 6 14 6H-4Q-7 6-8 4Z', c), path('M-8 4H22Q18 6 14 6H-4Q-7 6-8 4Z', d)) + bell(x + k * 25, 204);
  const suit = (side, c, d) => path(side < 0 ? 'M80 140C60 140 54 160 53 180C52 198 60 208 80 208Z' : 'M80 140C100 140 106 160 107 180C108 198 100 208 80 208Z', c) +
    [[162, 0.7], [186, 1]].map(([y, k]) => path(`M${80 + side * 13} ${y - 11}L${80 + side * (13 + 8 * k)} ${y}L${80 + side * 13} ${y + 11}L${80 + side * (13 - 8 * k)} ${y}Z`, d)).join('');
  const ruff = times(7, (i) => { const x = 47 + i * 11; const y = [139, 144, 147.6, 149, 147.6, 144, 139][i]; return path(`M80 128L${x - 7.4} ${y - 2}Q${x} ${y + 12} ${x + 7.4} ${y - 2}Z`, i % 2 ? GOLD : WHITE) + circle(x, y + 5.6, 2, i % 2 ? RED : GOLD); });
  return line(cord, '#D86F87', 5.6) + line(cord, PINK, 3) + foot(66, -1, BLUE, BLUED) + foot(94, 1, RED, REDD) + suit(-1, RED, GOLD) + suit(1, BLUE, WHITE) +
    circle(80, 164, 2.6, GOLD) + circle(80, 177, 2.6, GOLD) + circle(80, 190, 2.6, GOLD) + ruff;
}

/** Shrugging arm ending in an open palm; side -1 = left of the picture. */
function arm(side, sleeve, dark) {
  const x = (v) => 80 + side * v;
  return line(`M${x(22)} 153Q${x(40)} 178 ${x(56)} 164`, dark, 16) + line(`M${x(22)} 152Q${x(40)} 176 ${x(55)} 162`, sleeve, 13) +
    path(`M${x(48)} 157L${x(52)} 171L${x(64)} 167L${x(60)} 152Z`, WHITE) + oval(x(61), 157, 9.6, 6.4, SHADE) + oval(x(61), 155.6, 9.2, 5.6, PINK) + line(`M${x(53)} 154L${x(50)} 148`, PINK, 4.4);
}

/** The culprit: a flat battery, crosses for eyes, tongue out. */
const deadBattery = () => group('translate(20 134) rotate(-12)', rect(-4, -25, 8, 5, '#C9D4DC', 1.4), rect(-9, -21, 18, 40, INK, 3.4), rect(-7.4, -19.4, 14.8, 36.8, GOLD, 2), rect(-7.4, -6, 14.8, 23.4, '#33425F', 2),
  rect(-7.4, -6, 14.8, 3, '#33425F'), line('M-5.4 0L-1.6 4M-1.6 0L-5.4 4M1.6 0L5.4 4M5.4 0L1.6 4M-3.6 9.4Q0 7 3.6 9.4', WHITE, 1.4), path('M0 8.6H3.6V12Q1.8 14.6 0 12Z', ROSE), line('M-3-13H3', INK, 1.6), rect(-6.2, -18.4, 3, 11, '#FFE59A', 1));

/** The computer mouse seen from below, its battery hatch open and empty. */
const wirelessMouse = () => group('translate(140 131) rotate(14)', path('M-15-8C-15-25-8-31 0-31S15-25 15-8V9C15 20 8 25 0 25S-15 20-15 9Z', INK), path('M-13-8C-13-23-7-29 0-29S13-23 13-8V9C13 18.6 7 23 0 23S-13 18.6-13 9Z', WHITE), path('M13-8V9C13 18.6 7 23 0 23C6 20 8 14 8 6V-10C8-20 6-26 2-28.8C8-28 13-22 13-8Z', '#CBD6DF'),
  line('M0-28.6V-13M-12.6-12H12.6', '#8D9AB3', 1.4), rect(-2.2, -24, 4.4, 8.6, INK, 2.2), rect(-1, -22.6, 2, 3.4, RED, 1),
  rect(-7.4, -7, 14.8, 24, INK, 2.4), rect(-5.6, -5.2, 11.2, 20.4, '#33425F', 1.4), line('M-3.4-2.4H3.4M-2.6 11.4L-2.6 9.4L0 7.6L2.6 9.4V11.4', '#A7B6BF', 1.3)) +
  // the hatch cover has popped off
  group('translate(127 176) rotate(-28)', rect(-6, -9, 12, 18, INK, 2), rect(-4.6, -7.6, 9.2, 15.2, WHITE, 1.2), line('M-2-3.6H2M-2 -1.2H2', '#8D9AB3', 1.1));

export function excuse() {
  return backdrop() + pointer(8, 10, 1.5, 0) + pointer(132, 14, 1.2, 12) + pointer(6, 186, 1.3, -14) + body() + arm(-1, BLUE, BLUED) + arm(1, RED, REDD) + deadBattery() + wirelessMouse() + face() + hat();
}
