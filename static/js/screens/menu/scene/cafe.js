// The corner café: zinc roof, first floor with shutters, striped awning, and the window
// on which the title is painted. Drawn in street units, front wall from x = 30 to 690.
import {
  rect, path, line, circle, poly, group, times, seeded, layerSvg, frenchWindow, zincRoof, chimney,
} from './kit.js';

const [L, R] = [30, 690];

/** Neighbouring fronts, only seen when the window is wide. */
function neighbours(P) {
  const front = (x, w, y, wall, side) => {
    const bays = Math.round(w / 120);
    const pitch = w / bays;
    return rect(x, y, w, 700 - y, wall) + zincRoof(x, y, w, 84, P, { dormers: bays, lit: P.evening ? [side] : [] }) + rect(x - 4, y - 4, w + 8, 12, P.houseTrim) +
      times(3, (f) => times(bays, (b) => frenchWindow(x + b * pitch + pitch / 2 - 24, y + 34 + f * 128, 48, 88, P, { lit: P.evening && (f + b * 2 + side) % 4 === 0, shutters: false })) + rect(x, y + 142 + f * 128, w, 6, P.houseTrim)) +
      rect(x, 590, w, 110, P.woodDark) + times(bays, (b) => rect(x + b * pitch + 12, 606, pitch - 24, 74, P.evening ? P.lit : P.glass));
  };
  return front(-570, 480, 250, P.houseShade, 0) + front(-90, 122, 226, P.houseShade, 1) + front(940, 480, 270, P.houseShade, 2);
}

/** The side of the house going down the street, in shadow. */
function flank(P) {
  const rows = times(3, (i) => {
    const x = 702 + i * 17;
    const w = 9 - i * 1.4;
    return poly([[x, 238 + i * 9], [x + w, 243 + i * 9], [x + w, 312 + i * 6], [x, 314 + i * 5]], i === 1 && P.evening ? P.lit : P.glass) +
      poly([[x, 436 + i * 6], [x + w, 440 + i * 6], [x + w, 640 - i * 4], [x, 650 - i * 4]], i === 0 && P.evening ? P.litDeep : P.farGlass);
  });
  return poly([[R, 200], [748, 236], [748, 668], [R, 696]], P.houseShade) + poly([[R, 200], [748, 236], [724, 168], [664, 132]], P.roofDark) +
    poly([[R, 194], [752, 232], [752, 240], [R, 206]], P.houseTrim) + poly([[R, 336], [748, 344], [748, 350], [R, 345]], P.houseTrim) + rows;
}

function upstairs(P) {
  const pitch = (R - L) / 5;
  const lit = { dawn: [3], day: [], dusk: [0, 3], night: [1, 4] }[P.phase];
  const wall = rect(L, 196, R - L, 150, P.house) + rect(L, 206, R - L, 9, P.houseShade) +
    times(2, (k) => times(4, (i) => rect(k ? R - 20 + (i % 2) * 5 : L, 218 + i * 30, 20 - (i % 2) * 5, 26, P.houseTrim, 1)));
  return chimney(120, 142, 4, 46, P) + chimney(520, 142, 3, 34, P) + zincRoof(L - 4, 200, R - L + 8, 70, P, { dormers: 4, lit: P.evening ? [2] : [] }) + wall +
    rect(L - 12, 190, R - L + 24, 9, P.houseTrim, 2) + rect(L - 7, 199, R - L + 14, 5, P.houseTrim) + times(32, (i) => rect(L + 4 + i * 20.6, 204, 9, 5, P.houseTrim)) +
    times(5, (i) => frenchWindow(L + i * pitch + pitch / 2 - 21, 224, 42, 98, P, { lit: lit.includes(i), box: i % 2 ? 0 : 0.92, seed: 5 + i * 13 }));
}

/** What one makes out through the glass: bar, bottles, lamps. Kept dark so the title reads. */
function interior(P) {
  const random = seeded(404);
  const lamp = (x, y) => line(`M${x} 424V${y - 12}`, P.insideDark, 2) + path(`M${x - 17} ${y}C${x - 15} ${y - 15} ${x + 15} ${y - 15} ${x + 17} ${y}Z`, P.woodDark) + (P.evening ? circle(x, y + 2, 34, P.insideGlow) : '') + circle(x, y + 2, 6.5, P.evening ? '#FFF3CF' : P.insideGlow);
  const shelf = (y) => rect(92, y, 440, 4, P.insideDark) + times(30, (i) => {
    const h = 13 + random() * 13;
    const w = 6 + random() * 3;
    return random() > 0.2 ? rect(98 + i * 14.6, y - h, w, h, P.insideGlow, 2) + rect(98 + i * 14.6 + w * 0.32, y - h - 5, w * 0.36, 6, P.insideGlow) : '';
  });
  return rect(60, 420, 625, 272, P.inside) + rect(80, 440, 464, 118, P.insideDark, 4) + shelf(490) + shelf(538) +
    rect(60, 566, 520, 40, P.insideDark) + rect(60, 562, 520, 6, P.insideGlow) + [120, 316, 508].map((x) => lamp(x, 452)).join('');
}

function shopfront(P) {
  const post = (x, w) => rect(x, 408, w, 284, P.wood) + rect(x, 408, 3, 284, P.woodLight) + rect(x + w - 3, 408, 3, 284, P.woodDark) + rect(x + 6, 448, w - 12, 128, P.woodDark, 2) + rect(x + 8, 450, w - 14, 125, P.wood, 2) + rect(x - 3, 432, w + 6, 8, P.woodLight, 2) + rect(x - 3, 672, w + 6, 20, P.woodDark);
  const panels = times(4, (i) => rect(66 + i * 126, 620, 116, 52, P.woodDark, 3) + rect(69 + i * 126, 623, 113, 49, P.woodLight, 3) + rect(71 + i * 126, 625, 108, 44, P.wood, 3));
  const glint = path('M92 428H168L92 560ZM196 428H214L110 606H92Z', '#FFFFFF', `opacity="${P.phase === 'day' ? 0.13 : 0.07}"`);
  const door = rect(590, 424, 74, 268, P.woodDark) + rect(597, 436, 60, 246, P.wood) + rect(604, 446, 46, 142, P.insideGlow, 2) + rect(604, 446, 46, 142, P.evening ? P.litDeep : P.glass, 2) +
    path('M604 446H632L604 548Z', '#FFFFFF', 'opacity=".2"') + rect(604, 604, 46, 66, P.woodDark, 2) + rect(607, 607, 42, 62, P.woodLight, 2) + rect(609, 609, 38, 58, P.wood, 2) + circle(655, 596, 4.4, P.brass) + rect(653.4, 580, 3.2, 30, P.brass, 1.6);
  return interior(P) + glint + rect(60, 420, 524, 5, P.woodDark) + rect(56, 604, 532, 90, P.wood) + rect(52, 600, 540, 9, P.woodLight, 2) + rect(52, 607, 540, 3, P.woodDark) + panels +
    door + post(30, 30) + post(660, 30) + rect(580, 420, 12, 274, P.woodDark) + rect(582, 420, 4, 274, P.woodLight) + rect(26, 686, 668, 8, P.paveDark);
}

function awning(P) {
  const [y0, y1, n] = [338, 408, 13];
  const at = (i, y) => (y === y0 ? 40 + (640 * i) / n : 14 + (692 * i) / n);
  const strip = (i) => {
    const [a, b, c, d] = [at(i, y0), at(i + 1, y0), at(i + 1, y1), at(i, y1)];
    const [main, dark] = i % 2 ? [P.cloth, P.clothDark] : [P.awning, P.awningDark];
    return poly([[a, y0], [b, y0], [c, y1], [d, y1]], main) + path(`M${d} ${y1}H${c}V${y1 + 14}Q${(c + d) / 2} ${y1 + 32} ${d} ${y1 + 14}Z`, dark) +
      path(`M${d} ${y1}H${c}V${y1 + 10}Q${(c + d) / 2} ${y1 + 27} ${d} ${y1 + 10}Z`, main) + path(`M${a} ${y0}H${b}L${b + (c - b) * 0.22} ${y0 + 15}H${a + (d - a) * 0.22}Z`, dark);
  };
  return path('M22 404H698V452H22Z', P.woodDark, 'opacity=".62"') + times(n, strip) + line(`M14 ${y1}H706`, P.awningDark, 2) + rect(34, 330, 652, 9, P.houseTrim, 2) + rect(34, 337, 652, 3, P.houseShade);
}

/** The word on the glass: gold leaf edge, porcelain face, red shade, as a sign painter does. */
function title(text, P) {
  const set = (dx, dy, attrs) => `<text x="${316 + dx}" y="${570 + dy}" text-anchor="middle" font-family="Shrikhand, serif" font-size="164" ${attrs}>${text}</text>`;
  const shade = times(8, (i) => set(8 - i, 8 - i, `fill="${i < 2 ? P.insideDark : P.awning}" stroke="${i < 2 ? P.insideDark : P.awning}" stroke-width="7" stroke-linejoin="round"`));
  return group('rotate(-3 322 520)', shade + set(0, 0, `fill="#FFC53D" stroke="#FFC53D" stroke-width="7" stroke-linejoin="round"`) + set(0, 0, 'fill="#FFFDF6"'));
}

function terraceSide(P) {
  const pot = (x) => path(`M${x - 22} 650H${x + 22}L${x + 17} 696H${x - 17}Z`, P.pot) + rect(x - 25, 645, 50, 10, P.pot, 2) + path(`M${x + 6} 655H${x + 21}L${x + 17} 696H${x + 4}Z`, P.brickDark) + rect(x - 3, 596, 6, 50, P.brickDark) +
    circle(x, 578, 31, P.leaf) + circle(x - 9, 568, 17, P.leafLight) + [[-18, 584], [6, 594], [14, 572], [-2, 556]].map(([dx, y]) => circle(x + dx, y, 4, P.leafLight)).join('');
  const board = group('translate(546 700) rotate(-3)', path('M-6 4L4-86H52L64 4H56L46-70H10L2 4Z', P.brickDark) + rect(0, -90, 56, 78, P.brass, 3) + rect(5, -85, 46, 68, '#26303A', 2) +
    line('M14-74H42M12-62H44M12-52H36M12-42H40', '#E8EEF2', 2.2, 'opacity=".85"') + path('M28-37C32-32 35-30 35-26.500A4 4 0 0 1 29-24L30-20H26L27-24A4 4 0 0 1 21-26.500C21-30 24-32 28-37Z', '#FFC53D'));
  return pot(44) + pot(676) + board;
}

function ground(P) {
  const joints = times(16, (i) => `M${-500 + i * 130} 704L${-560 + i * 138} 770`);
  const random = seeded(99);
  const setts = times(5, (r) => times(44, (i) => {
    const h = 17 + r * 4;
    const w = 34 + r * 6;
    const y = 792 + r * 20 + (r * (r - 1)) * 2;
    const x = 430 + (i - 22) * (w + 4) + (r % 2 ? w / 2 : 0);
    return random() > 0.25 && x > -620 && x < 1480 ? rect(x, y, w, h, P.cobble, 6) : '';
  }));
  return rect(-600, 690, 2100, 82, P.pave) + rect(-600, 690, 2100, 10, P.paveDark) + line(joints + 'M-600 732H1500', P.paveDark, 1.8) + rect(-600, 768, 2100, 7, P.paveLight) + rect(-600, 775, 2100, 12, P.paveDark) + rect(-600, 787, 2100, 300, P.road) + setts;
}

/** Café layer: 2100 × 1300 units, drawn from (-600, -320). */
export function cafeSvg(P, text) {
  return layerSvg([-600, -320, 2100, 1300], neighbours(P) + ground(P) + flank(P) + upstairs(P) + shopfront(P) + title(text, P) + awning(P) + terraceSide(P));
}
