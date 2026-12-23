// trumps-evening.js — trumps 16 to 21: golden hour, sunset, dusk, and the tower lit up at night.
import {
  rect, path, line, circle, oval, poly, group, fade, times, seeded, sky, halo, cloud, spark, birds,
  arch, warp, tile, tiles, facade, mansard, lamp, pigeon, cat, pixel, eiffel,
} from './trumps-kit.js';

/* 16 — Pixel at the helm of a toy sailboat, on the garden pond. */
function toySailboat() {
  const water = ['#5BA7AE', '#4590A0', '#8CC5BE', '#FFE3A0'];
  const p = ['#F0C48A', '#FFE2B4', '#C9935F', '#7D7F98'];
  const palace = rect(-4, 74, 168, 38, p[0]) + poly([[-4, 74], [0, 64], [160, 64], [164, 74]], '#6E7FA0') + rect(-4, 73, 168, 2.6, p[1]) + rect(-4, 90, 168, 1.8, p[1]) + times(16, (i) => rect(3 + i * 10, 79, 4, 8, p[3]) + arch(2.6 + i * 10, 94, 4.8, 14, p[2])) +
    rect(57, 58, 46, 53, p[1]) + times(4, (i) => rect(62 + i * 10.6, 64, 4.6, 10, p[3]) + arch(61.6 + i * 10.6, 82, 5.4, 26, p[2])) + rect(55, 56, 50, 3, p[2]) + path('M62 56C64 42 72 36 80 36S96 42 98 56Z', '#6E7FA0') + path('M62 56C64 42 72 36 80 36C74 42 71 48 70 56Z', '#96A5BF') + rect(76, 28, 8, 9, p[1]) + path('M75 28L80 22L85 28Z', '#6E7FA0') + line('M80 22V14', '#6E7FA0', 1.2) + path('M80 14H89L87 17L89 20H80Z', '#D93A2B') +
    [[-8, 60], [142, 60]].map(([x, y]) => rect(x, y, 26, 48, p[0]) + path(`M${x - 1} ${y}L${x + 4} ${y - 14}H${x + 22}L${x + 27} ${y}Z`, '#6E7FA0') + rect(x + 6, y + 8, 5, 10, p[3]) + rect(x + 15, y + 8, 5, 10, p[3]) + arch(x + 8, y + 26, 10, 22, p[2])).join('');
  const glints = (list, c, w = 2) => line(list.map(([x, y, l]) => `M${x} ${y}h${l}`).join(''), c, w);
  const boat = group('rotate(5 80 180)',
    line('M80 188V50', '#7A4B34', 3.4), line('M82 172H132', '#8E5836', 3),
    path('M84 56C104 86 126 130 131 168C116 172 98 172 84 169Z', '#F05A3C'), path('M84 56C90 65 96.4 76 102.6 88C96 90 90 90 84 89Z', '#FFF6E6'), path('M84 116C96 117.4 107 116.4 116.4 114C120.4 122 123.6 131 126 140C112 144 98 144.4 84 143Z', '#FFF6E6'),
    path('M84 56C88 62 92 69 96 76C92 104 90 140 92 170.6C89 170.4 86 169.8 84 169Z', '#1B2A4A', 'opacity=".12"'),
    path('M76 60C70 96 54 140 34 166C48 172 64 172 76 168Z', '#FFD35C'), path('M76 60C75 98 71 140 66 170.6C70 170.2 73 169.4 76 168Z', '#E9AE2E'), line('M58 122C64 124 70 124 75.6 122.6M46 148C56 152 66 152 75.4 149', '#E9AE2E', 1.3),
    path('M80 50H96L92 53.6L96 57H80Z', '#17408B'),
    path('M22 180C50 186 108 186 142 174C138 194 126 206 108 208H56C38 206 27 194 22 180Z', '#17408B'), path('M22 180C50 186 108 186 142 174L140.6 180C108 191 52 191 24 186Z', '#F4F8FA'), path('M29 193.6C54 199 108 199 134 188C128 200 120 206 108 208H56C43 206.6 34.6 201 29 193.6Z', '#D93A2B'));
  const captain = pixel(112, 183, 1.05) + group('translate(113.6 163) rotate(6)', path('M-7 0C-8-7 8-8 8-1Z', '#F4F8FA') + rect(-7.4, -1.6, 15.6, 3, '#1B2A4A', 1) + path('M6 1.4C11 .6 13 2 13 3L6 2.4Z', '#1B2A4A') + circle(0.6, -3.4, 1.5, '#FFC53D'));
  const duck = (x, y, k, body, head) => group(`translate(${x} ${y}) scale(${k})`, path('M-12-4C-10 2 8 3 10-4C10-8 4-8 2-7C-2-7-6-5-12-4Z', body), circle(8, -11, 4, head), path('M4-9H10V-4H4Z', head), path('M11.4-12L16.4-10L11.4-9Z', '#F28A2E'), circle(9.4, -12, 0.8, '#1B2A4A'), line('M-14 2H14', water[2], 1.4));
  return sky(['#8FBECB', '#BFCFBE', '#ECD79C', '#FFCB74', '#FFB565'], 0, 112) + halo(128, 40, [[36, '#FBD88C'], [24, '#FFE7A8'], [14, '#FFF8DC']]) + cloud(28, 32, 0.9, '#FFF1D2') + palace +
    [[-2, 104, 12], [14, 108, 10], [30, 107, 11], [46, 110, 8], [114, 110, 8], [130, 107, 11], [146, 108, 10], [162, 104, 12]].map(([x, y, r], i) => circle(x, y, r, i % 2 ? '#4F8E4A' : '#3B7A48') + circle(x + 2, y - 3, r * 0.55, '#8FB44E')).join('') +
    rect(0, 110, 160, 7, '#FFE9C2') + rect(0, 116, 160, 3, p[2]) + rect(0, 119, 160, 117, water[0]) + path('M0 150Q40 144 80 150T160 150V236H0Z', '#509CA8') + path('M0 196Q40 188 80 196T160 196V236H0Z', water[1]) +
    glints([[4, 128, 26], [44, 125, 18], [92, 128, 30], [138, 124, 18], [8, 140, 14], [130, 140, 24], [2, 158, 18], [146, 156, 12], [0, 176, 12]], water[2]) + glints([[118, 123, 22], [112, 132, 14], [126, 134, 16], [136, 147, 16], [12, 148, 10]], water[3], 2.2) +
    fade(0.45, path('M40 212H124C120 224 104 232 84 236H70C54 230 44 222 40 212Z', '#1B4F6E')) + boat + captain +
    path('M8 206Q24 198 40 206T72 206T104 206T136 206T168 206V236H0V206Z', water[1]) + line('M10 206Q24 199 40 206T72 206T104 206T136 206T160 207', '#D9F0E4', 2.4) + glints([[20, 216, 24], [70, 214, 30], [120, 217, 22], [4, 226, 18], [96, 227, 26]], water[2]) + glints([[56, 221, 14], [130, 226, 14]], water[3]) +
    duck(26, 232, 1, '#FFF6E6', '#FFF6E6') + duck(48, 232, 0.55, '#FFD35C', '#FFD35C') + duck(62, 233, 0.5, '#FFD35C', '#FFD35C');
}

/* 17 — A rounded façade with its wrought-iron balconies, in raking light. */
function roundedFacade() {
  const c = { wall: '#FFD9A0', warm: '#FFEBC4', shade: '#E8A56E', deep: '#C57C58', glass: '#6B7CA0', iron: '#2B3558', lit: '#FFF3C4' };
  const [cx, R] = [80, 57];
  // Seen from the street: the higher the storey, the stronger the curve.
  const sag = (y) => (214 - y) * 0.105;
  const X = (deg) => cx + R * Math.sin((deg * Math.PI) / 180);
  const Y = (y, deg) => y + sag(y) * (1 - Math.cos((deg * Math.PI) / 180));
  const strip = (a, b, y0, y1, fill) => {
    const n = Math.ceil((b - a) / 12);
    const pts = [];
    for (let i = 0; i <= n; i++) { const d = a + ((b - a) * i) / n; pts.push([X(d), Y(y0, d)]); }
    for (let i = n; i >= 0; i--) { const d = a + ((b - a) * i) / n; pts.push([X(d), Y(y1, d)]); }
    return poly(pts, fill);
  };
  const ring = (y0, y1, out, fill) => {
    const pts = [];
    for (let i = 0; i <= 18; i++) { const a = -90 + i * 10; pts.push([cx + (R + out) * Math.sin((a * Math.PI) / 180), Y(y0, a)]); }
    for (let i = 18; i >= 0; i--) { const a = -90 + i * 10; pts.push([cx + (R + out) * Math.sin((a * Math.PI) / 180), Y(y1, a)]); }
    return poly(pts, fill);
  };
  const floors = [76, 103, 130, 157];
  const bays = [-72, -48, -24, 0, 24, 48, 72];
  const windows = floors.map((y, f) => bays.map((b, i) => strip(b - 9.4, b + 9.4, y - 1.6, y + 0.6, c.warm) + strip(b - 7, b + 7, y + 2, y + 22, i === 0 || (i === 2 && f === 2) || (i === 1 && f === 0) ? c.lit : c.glass) + strip(b - 0.7, b + 0.7, y + 2, y + 22, c.warm)).join('')).join('');
  const balcony = (y, continuous) => (continuous ? ring(y + 13, y + 14.6, 4, c.iron) + ring(y + 21.6, y + 23.8, 4, c.warm) + times(31, (i) => { const d = -84 + i * 5.6; const x = cx + (R + 4) * Math.sin((d * Math.PI) / 180); return line(`M${x.toFixed(1)} ${Y(y + 14, d).toFixed(1)}V${Y(y + 21.6, d).toFixed(1)}`, c.iron, 1); }) + ring(y + 23.8, y + 25.4, 3, c.deep)
    : bays.map((b) => strip(b - 9, b + 9, y + 14, y + 15.4, c.iron) + strip(b - 9, b + 9, y + 21, y + 22.4, c.iron) + times(5, (i) => strip(b - 8.4 + i * 4, b - 7.4 + i * 4, y + 14, y + 22, c.iron))).join(''));
  const neighbour = (q, wallc, trim, glass, roofc) => {
    const m = warp(q);
    return poly(q, wallc) + times(5, (f) => tile(m, 0, 0.185 + f * 0.19, 1, 0.2 + f * 0.19, trim) + times(3, (b) => tile(m, 0.1 + b * 0.31, 0.045 + f * 0.19, 0.27 + b * 0.31, 0.16 + f * 0.19, glass))) +
      poly([q[0], [q[0][0] + 2, q[0][1] - 15], [q[1][0] - 2, q[1][1] - 18], q[1]], roofc);
  };
  const shop = [-60, -30, 0, 30, 60].map((b) => strip(b - 12, b + 12, 190, 222, '#7A3E3A') + strip(b - 10.4, b + 10.4, 192, 208, b === 0 ? '#5C2C32' : '#FFE09A') + strip(b - 14, b + 14, 185, 191, b === 0 ? '#D93A2B' : '#1F8A57') + strip(b - 14, b + 14, 191, 193, b === 0 ? '#A8241C' : '#166B45')).join('');
  return sky(['#7F9FBF', '#B9B3B4', '#EBBB90', '#FFAA68', '#FF9A5C'], 0, 190) + halo(14, 96, [[70, '#F6C08A'], [48, '#FFD08C'], [28, '#FFE9B4']]) + cloud(128, 34, 0.9, '#FFE0BC') + cloud(22, 48, 0.8, '#FFE9CC') +
    neighbour([[-10, 118], [32, 104], [32, 224], [-10, 220]], '#D79A78', '#EDBB92', '#7C6E8E', '#75708F') + neighbour([[128, 104], [170, 118], [170, 220], [128, 224]], '#A86A62', '#C5887A', '#5E5478', '#554F74') +
    strip(-90, 90, 70, 222, c.wall) + strip(-90, -58, 70, 222, c.warm) + strip(26, 90, 70, 222, c.shade) + strip(62, 90, 70, 222, c.deep) +
    windows + balcony(76, true) + balcony(103, false) + balcony(130, false) + balcony(157, true) +
    // cornice, drum and dome
    ring(62, 69, 6, c.warm) + ring(69, 72, 4, c.deep) + path('M27 71C27 38 50 21 80 21S133 38 133 71Q80 53 27 71Z', '#5E7096') + path('M27 71C27 38 50 21 80 21C58 28 46 44 45 65.4Q35 67.6 27 71Z', '#93A3BF') + path('M133 71C133 38 110 21 80 21C104 30 114 46 115 65.4Q125 67.6 133 71Z', '#434F78') +
    line('M80 21V61M80 21C66 28 60 44 59.6 62.6M80 21C94 28 100 44 100.4 62.6', '#C5CCDA', 1.2) + [[52, 51, 4.4], [80, 46, 7], [108, 51, 4.4]].map(([x, y, w]) => oval(x, y, w, 7.6, c.warm) + oval(x, y, w * 0.6, 5, x === 52 ? c.lit : c.iron)).join('') +
    rect(72, 15, 16, 7, c.warm) + path('M73 15C74 9 86 9 87 15Z', '#5E7096') + line('M80 10V2', c.iron, 1.6) + circle(80, 3, 1.7, '#FFC53D') + ring(181, 185, 3, c.warm) + shop +
    rect(0, 220, 160, 16, '#8A5C66') + path('M0 219Q80 225 160 219V224Q80 230 0 224Z', '#F2C59A') + lamp(20, 232, 48, '#26304A', '#FFF3C4') + pigeon(112, 233, 0.8, { flip: true }) + pigeon(140, 232, 0.7);
}

/* 18 — The corner of two boulevards at sunset. */
function haussmannCorner() {
  const sun = { wall: '#FFB98A', trim: '#FFD9B0', glass: '#8E6A94' };
  const mid = { wall: '#E08E84', trim: '#F7B7A0', glass: '#71508A' };
  const dim = { wall: '#A2638A', trim: '#C27F98', glass: '#5A3E78' };
  const [iron, lit, roof, roof2, roof3] = ['#33244F', '#FFE08A', '#8C84B4', '#6C639C', '#4E4682'];
  // Storeys of one side: v runs from cornice (0) to pavement (1); the ground floor takes the last 21 %.
  const side = (q, cols, p, isLit) => {
    const m = warp(q);
    const fh = 0.158;
    return poly(q, p.wall) + times(5, (f) => times(cols, (b) => {
      const u = (b + 0.28) / cols;
      const w = 0.44 / cols;
      const v = f * fh;
      return tile(m, u - w * 0.2, v + 0.016, u + w * 1.2, v + 0.028, p.trim) + tile(m, u, v + 0.028, u + w, v + 0.138, isLit(f, b) ? lit : p.glass) + tile(m, u + w * 0.45, v + 0.028, u + w * 0.55, v + 0.138, p.trim) +
        tiles(m, [[u - w * 0.25, v + 0.1, u + w * 1.25, v + 0.108], ...[0, 1, 2, 3, 4].map((i) => [u - w * 0.2 + i * w * 0.33, v + 0.1, u - w * 0.12 + i * w * 0.33, v + 0.142])], iron);
    }) + tile(m, 0, v0(f, fh), 1, v0(f, fh) + 0.012, p.trim)) + [1, 4].map((f) => tiles(m, [[0, f * fh + 0.094, 1, f * fh + 0.104], [0, f * fh + 0.142, 1, f * fh + 0.154],
        ...Array.from({ length: cols * 8 }, (_, i) => [i / (cols * 8), f * fh + 0.1, (i + 0.28) / (cols * 8), f * fh + 0.146])], iron)).join('') +
      tile(m, 0, 0.79, 1, 1, '#4A2C50') + times(cols, (b) => tile(m, (b + 0.12) / cols, 0.862, (b + 0.88) / cols, 0.985, lit)) + times(cols * 2, (b) => tile(m, b / (cols * 2), 0.8, (b + 1) / (cols * 2), 0.862, b % 2 ? '#FFF1DE' : '#D93A2B'));
  };
  const v0 = (f, fh) => (f + 1) * fh - 0.012;
  const L = [[-14, 92], [60, 58], [60, 212], [-14, 206]];
  const M = [[60, 58], [100, 58], [100, 212], [60, 212]];
  const Rr = [[100, 58], [174, 92], [174, 206], [100, 212]];
  const roofSide = (q, col, edge, flip) => {
    const m = warp(q);
    return poly(q, col) + times(3, (i) => tile(m, 0.12 + i * 0.3, 0.2, 0.27 + i * 0.3, 1, edge) + tile(m, 0.145 + i * 0.3, 0.3, 0.245 + i * 0.3, 0.92, i === (flip ? 0 : 2) ? lit : iron));
  };
  const chimney = (x, y, n, c) => rect(x, y, n * 5 + 2, 20, c) + rect(x - 1, y, n * 5 + 4, 2.4, '#F7B7A0') + times(n, (i) => rect(x + 1.6 + i * 5, y - 6, 3, 7, '#C4574A'));
  const person = (x, y, k, c, h) => group(`translate(${x} ${y}) scale(${k})`, circle(0, -16, 2.6, h), path('M-3.6-5C-4.4-13-2-13.4 0-13.4S4.4-13 3.6-5Z', c), line('M-1.4-5L-2.4 0M1.4-5L2.8-.4', iron, 2));
  return sky(['#6C80B4', '#A98BB2', '#E48F8E', '#FF8F66', '#FFB066'], 0, 200) + halo(6, 120, [[92, '#F79C76'], [66, '#FFB074'], [42, '#FFCB88'], [24, '#FFEDBE']]) + cloud(134, 34, 1.1, '#F6B3A4') + cloud(36, 22, 0.8, '#C79ABB') + birds([[116, 18, 4], [126, 24, 3]], iron) +
    chimney(16, 46, 3, '#C97A72') + chimney(126, 46, 3, '#8E5480') +
    roofSide([[-14, 72], [56, 34], [61, 58], [-14, 92]], roof, '#C9BBD4', false) + roofSide([[104, 34], [174, 72], [174, 92], [99, 58]], roof3, roof2, true) +
    side(L, 4, sun, (f, b) => (f === 3 && b === 2) || (f === 1 && b === 3)) + side(Rr, 4, dim, (f, b) => (f === 1 && b < 2) || (f === 3 && b === 1) || (f === 4 && b === 2) || (f === 0 && b === 3)) + side(M, 2, mid, (f, b) => f === 2 && b === 1) +
    poly([[-14, 88.6], [60, 54], [60, 58.6], [-14, 92.6]], sun.trim) + poly([[100, 54], [174, 88.6], [174, 92.6], [100, 58.6]], dim.trim) +
    // the corner dome
    rect(57, 52, 46, 7, mid.trim) + path('M58 52C57 32 64 18 80 14C96 18 103 32 102 52Z', roof2) + path('M58 52C57 32 64 18 80 14C70 24 67 38 68 52Z', roof) + path('M102 52C103 32 96 18 80 14C90 24 93 38 92 52Z', roof3) + arch(72, 32, 16, 20, mid.trim) + arch(75, 35, 10, 17, lit) + line('M80 35V52', mid.trim, 1.2) + rect(75, 10, 10, 5, mid.trim) + line('M80 10V2', iron, 1.6) + circle(80, 3, 1.6, '#FFC53D') +
    line('M60 58V178M100 58V178', '#FFD9B0', 1.6) +
    // pavement, crossing and passers-by
    path('M-2 205L60 211H100L162 205V216L104 221H56L-2 216Z', '#F2A98C') + rect(0, 216, 160, 20, '#5A4376') + path('M-2 214L56 219.6H104L162 214V220L104 236H56L-2 220Z', '#5A4376') + times(6, (i) => poly([[34 + i * 16, 224], [44 + i * 16, 224], [42 + i * 18.4, 236], [30 + i * 18.4, 236]], '#F7DCD0')) +
    person(38, 216, 1, '#17408B', '#F2C19B') + person(46, 217, 0.95, '#D93A2B', '#7B4A35') + person(124, 215, 1, '#1F6B4A', '#F2C19B') + pigeon(84, 219, 0.55) + lamp(110, 223, 50, iron, '#FFF0B8');
}

/* 19 — The colonnade of the Palais-Royal and its striped columns, the last sun behind them. */
function colonnade() {
  const [vx, vy] = [80, 122];
  const [glow, warm, mid, shade, deep, dark, chalk] = ['#FFD48A', '#FF9F6B', '#D9687A', '#9A4A80', '#64357A', '#33204F', '#FFEBDD'];
  const at = (x, y, z) => [vx + x / z, vy + y / z];
  // A striped drum standing on the court: the stripes tighten towards its edges.
  const drum = (x, h, z, rider = '') => {
    const [cx, base] = at(x, 116, z);
    const [r, top] = [12.6 / z, base - h / z];
    const X = (deg) => cx + r * Math.sin((deg * Math.PI) / 180);
    const low = (deg) => base + r * 0.3 * Math.cos((deg * Math.PI) / 180);
    const stripes = times(5, (i) => { const [a, b] = [-90 + i * 40, -70 + i * 40]; return poly([[X(a), top], [X(b), top], [X(b), low(b)], [X(a), low(a)]], dark); });
    const long = 46 / z;
    return poly([[cx - r, base], [cx + r, base], [cx + r + (cx - vx) * 0.42, base + long], [cx - r + (cx - vx) * 0.42, base + long]], shade) +
      path(`M${cx - r} ${top}V${base}A${r} ${r * 0.3} 0 0 0 ${cx + r} ${base}V${top}Z`, chalk) + stripes +
      `<path d="M${cx + (x < 0 ? -r : r * 0.1)} ${top}h${r * 0.9}V${base + r * 0.2}h${-r * 0.9}Z" fill="${deep}" opacity=".28"/>` +
      oval(cx, top, r, r * 0.3, chalk) + oval(cx, top, r * 0.78, r * 0.2, glow) + (rider && group(`translate(${cx} ${top + r * 0.12})`, rider));
  };
  // The far gallery, seen against the light: columns, entablature, balustrade and its globes.
  const gallery = rect(20, 90, 120, 34, '#FF8F6A') + halo(80, 113, [[30, '#FFA868'], [21, '#FFC574'], [12, '#FFF3CB']]) + rect(20, 113, 120, 10, '#C75A78') + path('M66 123L74 113H86L94 123Z', '#FFB46E') +
    times(11, (i) => { const x = 25 + i * 11; return rect(x - 2.6, 90, 5.2, 33, shade) + rect(x < 80 ? x + 1.2 : x - 2.6, 90, 1.4, 33, x === 80 ? shade : glow) + rect(x - 3.6, 88.6, 7.2, 2, mid) + rect(x - 3.6, 121, 7.2, 2.4, mid); }) +
    rect(18, 80, 124, 9, mid) + rect(18, 79, 124, 2, warm) + rect(18, 86.6, 124, 1.6, shade) + rect(20, 72, 120, 7, shade) + times(38, (i) => rect(21.4 + i * 3.14, 73.4, 1.4, 5, warm)) + rect(19, 71, 122, 1.8, warm) + times(6, (i) => rect(24 + i * 22, 70, 4, 9, mid) + circle(26 + i * 22, 68, 2, warm));
  // Palace wings closing the court on both sides.
  const wing = (q, wall, trim, glass, litAt) => {
    const m = warp(q);
    return poly(q, wall) + tile(m, 0, 0, 1, 0.05, trim) + tile(m, 0, 0.5, 1, 0.54, trim) + times(4, (b) => {
      const [u, w] = [0.07 + b * 0.24, 0.13];
      return tile(m, u, 0.12, u + w, 0.42, b === litAt ? glow : glass) + tile(m, u - 0.02, 0.62, u + w + 0.02, 1, deep) + tile(m, u + 0.02, 0.57, u + w - 0.02, 0.62, deep);
    });
  };
  const wings = wing([[-14, -8], [34, 58], [34, 124], [-14, 152]], '#8A4A86', '#C2708E', dark, 2) + wing([[126, 58], [174, -8], [174, 152], [126, 124]], '#7A4182', '#B0648C', dark, 1);
  const roofs = path('M34 59L-14-7V-20L31 46ZM126 59L174-7V-20L129 46Z', '#4B3C7E');
  // Nearest columns: the frame we look through, sunlit on their inner flank.
  const fluted = (x, side) => rect(x - 11, 14, 22, 212, deep) + times(4, (i) => rect(x + side * (-7 + i * 5) - 1, 14, 2, 212, i > 1 ? shade : dark)) + rect(side > 0 ? x + 8 : x - 11, 14, 3, 212, warm) +
    rect(x - 14, 8, 28, 7, shade) + rect(x - 12, 15, 24, 3.4, dark) + rect(x - 14, 222, 28, 14, shade) + rect(x - 12, 218, 24, 4.4, dark) + rect(x - 14, 222, 28, 1.6, warm) + rect(x - 14, 8, 28, 1.4, mid);
  const paving = line([-150, -96, -48, 0, 48, 96, 150].map((x) => `M${vx + x * 0.3} 123L${vx + x * 1.9} 236`).join('') + [3.2, 2.3, 1.7, 1.28].map((z) => `M0 ${(vy + 116 / z).toFixed(1)}H160`).join(''), '#E58A80', 0.9);
  return sky(['#3F3E86', '#6B4A94', '#A4559A', '#DC6A88', '#F98A6E'], -6, 96) + cloud(60, 30, 0.8, '#C76A9C') + cloud(108, 50, 0.6, '#EE8D8C') + birds([[92, 26, 4], [100, 32, 3]], dark) +
    wings + roofs + gallery + rect(0, 123, 160, 113, '#C75F7C') + path('M66 123H94L146 236H14Z', '#EE8A72') + path('M74 123H86L108 236H52Z', '#FFB57A') + paving +
    [[-54, 44, 4.4], [0, 26, 4.4], [54, 34, 4.4], [108, 44, 4.4], [-22, 24, 2.9], [30, 46, 2.9], [90, 28, 2.9]].map((d) => drum(...d)).join('') +
    drum(2, 32, 1.95) + drum(92, 54, 1.95) +
    drum(-36, 44, 1.24, cat(0, 0, 1.25, dark, { eyes: glow })) + drum(33, 26, 1.24, pixel(0, 0, 0.95, { flip: true, fur: '#A79CC4', shade: '#8276A6', pink: '#E58AA0' })) +
    fluted(3, 1) + fluted(157, -1) + rect(0, 0, 160, 8, dark) + rect(0, 7, 160, 1.6, shade);
}

/* 20 — Zinc rooftops at dusk below the Sacré-Cœur, a cat and a mouse at peace. */
function rooftops() {
  const [r2, r3, r4, zinc, lit, night] = ['#4A4184', '#363470', '#22254F', '#8C7BB8', '#FFD36B', '#161A3C'];
  const pots = (x, y, n, brick, pot, h = 22) => rect(x, y, n * 6 + 2, h, brick) + rect(x - 1.2, y, n * 6 + 4.4, 3, pot) + times(n, (i) => path(`M${x + 1.8 + i * 6} ${y}L${x + 2.4 + i * 6} ${y - 8}H${x + 5.6 + i * 6}L${x + 6.2 + i * 6} ${y}Z`, pot) + rect(x + 1.9 + i * 6, y - 9, 4.2, 1.7, brick));
  const skylight = (x, y, w, h, sk) => path(`M${x} ${y}h${w}l${sk} ${h}h${-w}Z`, lit) + line(`M${x + w / 2} ${y}l${sk} ${h}M${x + sk / 2} ${y + h / 2}h${w}`, '#E08A4A', 1);
  const seams = (x0, x1, y0, y1, lean, step, c) => line(times(Math.floor((x1 - x0) / step), (i) => `M${x0 + i * step} ${y0}L${x0 + i * step + lean} ${y1}`), c, 1);
  const [chalk, blush, mauve] = ['#FBDDDC', '#E9B7C9', '#C08BB6'];
  // Tall ribbed domes on their drums, the porch and the bell tower behind.
  const dome = (x, y, w, h) => path(`M${x - w} ${y}C${x - w * 1.12} ${y - h * 0.5} ${x - w * 0.5} ${y - h * 0.86} ${x} ${y - h}C${x + w * 0.5} ${y - h * 0.86} ${x + w * 1.12} ${y - h * 0.5} ${x + w} ${y}Z`, chalk) +
    path(`M${x} ${y - h}C${x + w * 0.5} ${y - h * 0.86} ${x + w * 1.12} ${y - h * 0.5} ${x + w} ${y}H${x + w * 0.36}C${x + w * 0.5} ${y - h * 0.5} ${x + w * 0.24} ${y - h * 0.86} ${x} ${y - h}Z`, mauve) + rect(x - w * 0.16, y - h - w * 0.36, w * 0.32, w * 0.5, chalk) + line(`M${x} ${y - h - w * 0.36}v${-w * 0.36}`, chalk, 1);
  const drum = (x, y, w, h, n) => rect(x - w, y - h, 2 * w, h, blush) + times(n, (i) => arch(x - w + ((i + 0.22) * 2 * w) / n, y - h + 2, (1.12 * w) / n, h - 2, '#8E5C97')) + rect(x - w - 1, y - h - 1, 2 * w + 2, 2, chalk);
  const sacre = group('translate(100 112)', rect(26, -46, 9, 46, blush) + rect(31, -46, 4, 46, mauve) + arch(28, -42, 5, 9, '#8E5C97') + path('M24.6-46L30.5-59L36.4-46Z', chalk) +
    rect(-26, -14, 52, 18, blush) + rect(14, -14, 12, 18, mauve) + [-21, 21].map((x) => drum(x, -14, 5.6, 7, 3) + dome(x, -21, 5.6, 15)).join('') + drum(0, -14, 12, 14, 6) + dome(0, -28, 12, 32) +
    path('M-13-8L0-17L13-8Z', chalk) + rect(-13, -8, 26, 12, chalk) + [-10.6, -3.2, 4.2].map((x) => arch(x, -5, 6.4, 9, '#7A4E8C')).join('') + times(4, (i) => arch(i < 2 ? -24 + i * 6 : 5.4 + i * 5, -9, 2.6, 7, '#8E5C97')));
  const hill = path('M-4 134C28 126 48 112 72 108H128C146 112 156 118 166 124V170H-4Z', '#6A4A92') + times(13, (i) => circle(46 + i * 10, 122 - Math.sin((i / 12) * Math.PI) * 13, 6, i % 2 ? '#7C579E' : '#5C4188'));
  const house = (x, w, y, wall, k) => facade(x, y, w, 60, { wall, trim: '#7E68AC', glass: r3, floors: 4, bays: k, lit: (f, b) => (f * 5 + b * 3 + x) % 4 === 1 && f < 2, litColour: lit }) +
    mansard(x, y, w, 12, { roof: '#5D5C98', edge: zinc, glass: r3, dormers: k, brick: '#9C4F72', pot: '#D5715F', chimneys: [[w * 0.28, 10, 7]], lit: (i) => i === 1, litColour: lit });
  const stars = [[16, 16, 1], [48, 30, 0.8], [66, 12, 1], [128, 24, 0.8], [10, 48, 0.8], [150, 38, 0.9], [140, 10, 0.8], [58, 50, 0.7]].map(([x, y, r]) => circle(x, y, r, '#FFE9C0')).join('');
  return sky(['#262C66', '#423F88', '#72509C', '#B0629A', '#E77F84', '#FFA978'], 0, 140) + stars + spark(96, 14, 4.4, '#FFF6DC') + path('M32 14A15 15 0 1 0 45 39A17 17 0 0 1 32 14Z', '#FFE9B4') + cloud(150, 66, 0.8, '#A65C9C') + cloud(20, 88, 1.1, '#D8748C') +
    hill + sacre + times(9, (i) => circle(66 + i * 9, 118 - Math.sin((i / 8) * Math.PI) * 2, 5.4, i % 2 ? '#5C4188' : '#6F4E98')) + house(-6, 40, 140, '#6D5AA0', 4) + house(34, 38, 147, '#7A62A6', 3) + house(72, 40, 142, '#64539A', 4) + house(112, 54, 148, '#735CA2', 5) +
    // nearest ridge, where they sit
    pots(134, 158, 3, '#7F3D62', '#C4585A', 40) + path('M-6 236V212L34 188H132L166 206V236Z', r3) + path('M-6 212L34 188H132L166 206V210.6L131 192.4H35.4L-6 217Z', zinc) + seams(46, 132, 192.4, 236, 0, 13, r4) + line('M30 194L6 236M18 201L-8 236M137 195L158 236M149 201L174 236', r4, 1) + skylight(96, 206, 20, 18, 2) +
    pots(4, 176, 3, '#8E4569', '#D5665C', 42) + line('M122 188V150M113 154H131M115.4 159.4H128.6M117.4 164.8H126.6', night, 1.4) +
    group('translate(60 189)', cat(0, 0, 1.5, night, { flip: true })) + pixel(87, 189, 1.05, { flip: true, fur: '#9A9FCA', shade: '#767AA8', pink: '#E596B0' });
}

/* 21 — The Eiffel Tower by night, glittering over the Seine. */
function towerByNight() {
  const random = seeded(2121);
  const [base, H] = [180, 172];
  const u = H / 330;
  const halfWidth = (h) => (h < 57 ? 62.5 - (h / 57) * 28 : h < 115 ? 34 - ((h - 57) / 58) * 16 : 17 * Math.exp(-(h - 115) / 95) + 1);
  const stars = times(64, () => { const [x, y] = [random() * 160, random() * 150]; return circle(x, y, 0.4 + random() * 0.75, random() > 0.7 ? '#FFE9B4' : '#C9D6F5'); });
  const glitter = times(54, (i) => {
    const h = 4 + random() * 300;
    const w = halfWidth(h) * u * 1.1;
    const x = h < 112 ? (random() > 0.5 ? 1 : -1) * w * (0.55 + random() * 0.45) : (random() * 2 - 1) * w;
    return spark(80 + x, base - h * u, i % 9 === 0 ? 5.4 : 1.7 + random() * 2.2, '#FFFDF0');
  });
  const tree = (x, y, r, c) => circle(x, y, r, c);
  const reflection = times(17, (i) => { const y = 200 + i * 2.2; const w = (16 - i * 0.5) * (0.6 + random() * 0.6); return line(`M${(80 - w + random() * 6 - 3).toFixed(1)} ${y}h${(w * 2).toFixed(1)}`, i % 3 ? '#F6A93A' : '#FFE08A', 1.3); });
  const lights = [[6, 9], [22, 7], [34, 8], [126, 8], [140, 7], [154, 9]].map(([x, n]) => times(n, (i) => line(`M${x - 2 + random() * 3} ${200 + i * 3.6}h${2 + random() * 3}`, '#E8B95C', 1.1))).join('');
  const boat = path('M96 213H152L147 221H102Z', '#0A1030') + rect(104, 207, 40, 6, '#FFE08A', 2) + line('M110 207V213M117 207V213M124 207V213M131 207V213M138 207V213', '#0A1030', 1.2) + rect(103, 205, 42, 2.2, '#D7E0F2', 1) + line('M100 224H116M124 225H146', '#E8B95C', 1.2);
  return sky(['#0B1136', '#111A48', '#18255C', '#223472', '#2F4688'], 0, 196) + stars +
    path('M80 17L-40 -26V22ZM80 17L200 34V84Z', '#3D5499', 'opacity=".55"') + path('M80 17L-40 -10V10ZM80 17L200 46V70Z', '#8FA6DC', 'opacity=".45"') +
    path('M24 36A12 12 0 1 0 36 55A14 14 0 0 1 24 36Z', '#FFF0C4') + oval(80, 176, 74, 60, '#334180') + oval(80, 178, 58, 46, '#4F4B86') + oval(80, 180, 42, 32, '#7A5C82') +
    // trees and lit façades of the quays
    [[-6, 154, 22], [18, 160, 16], [136, 158, 20], [156, 150, 24]].map(([x, y, w], i) => rect(x, y, w, 40, i % 2 ? '#1A2658' : '#141E4A') + times(8, (k) => random() > 0.35 ? rect(x + 3 + (k % 3) * (w / 3.4), y + 5 + Math.floor(k / 3) * 8, 2.4, 3.8, '#FFD36B') : '')).join('') +
    eiffel(80, base, H, { iron: '#F2A02E', shade: '#C9741F', light: '#FFE79A', stretch: 1.12 }) + glitter + halo(80, 17, [[5, '#FFE79A'], [2.6, '#FFFFFF']]) +
    [[2, 182, 12], [16, 184, 10], [28, 186, 9], [132, 186, 9], [144, 184, 10], [158, 181, 13], [38, 188, 7], [122, 188, 7]].map(([x, y, r], i) => tree(x, y, r, i % 2 ? '#10294A' : '#0D2040')).join('') +
    // bridge parapet on its shallow arches, then the river
    rect(0, 196, 160, 40, '#14235A') + rect(0, 188, 160, 5, '#D9A04A') + rect(0, 192, 160, 7, '#7A4A3A') + times(5, (i) => path(`M${2 + i * 32} 200C${6 + i * 32} 192.6 ${26 + i * 32} 192.6 ${30 + i * 32} 200Z`, '#0A1030')) + times(6, (i) => line(`M${i * 32} 188V180`, '#0A1030', 1.2) + circle(i * 32, 179, 2.1, '#FFF0B8')) +
    path('M0 214Q40 210 80 214T160 214V236H0Z', '#101C4C') + reflection + lights + group('translate(-13 -3)', boat) +
    // quayside wall with the two friends
    path('M0 230H72Q76 230 76 236H0Z', '#070B26') + rect(0, 229, 74, 2.4, '#3D5499', 1) + cat(31, 230, 1.12, '#D27A3C', { collar: '#F4F8FA', flip: true }) + pixel(52, 230, 0.86, { fur: '#6C7BB0', shade: '#4B5890', pink: '#B9789C' });
}

export const EVENING = { 16: toySailboat, 17: roundedFacade, 18: haussmannCorner, 19: colonnade, 20: rooftops, 21: towerByNight };
