// trumps-morning.js — trumps 1 to 7: dawn on the parvis, then the city waking up.
import {
  rect, path, line, circle, oval, poly, group, fade, times, mirror, seeded, sky, halo, beams, rays, cloud, birds,
  lancet, warp, tile, facade, mansard, lamp, pigeon, cat, pixel, eiffel,
} from './trumps-kit.js';

/* 1 — Notre-Dame, west front, the sun rising behind it. */
function notreDame() {
  const [stone, light, deep, dark, warm] = ['#7A5485', '#B27F9C', '#5C3F70', '#33244F', '#FFD688'];
  const lancets = (x, y, w, h, gap) => lancet(x, y, w, h, dark) + lancet(x + w + gap, y, w, h, dark);
  // One tower: twin belfry bays with their louvres, buttresses and balustrade.
  const tower = rect(21, 32, 40, 68, stone) + lancets(28.5, 41, 10.5, 53, 4) +
    times(8, (i) => rect(28.5, 55 + i * 5, 10.5, 1.3, deep) + rect(43, 55 + i * 5, 10.5, 1.3, deep)) +
    line('M33.75 45V94M48.25 45V94', stone, 1) +
    rect(20, 32, 6, 68, light) + rect(56, 32, 6, 68, light) + rect(39.4, 40, 3.2, 56, light) +
    rect(18.5, 27, 45, 5.5, light) + times(9, (i) => rect(20.4 + i * 4.8, 28.6, 2.6, 2.4, deep)) +
    path('M19 27L20.5 22L22 27ZM60 27L61.5 22L63 27Z', light);
  const spire = path('M80 6L83 46L84.5 70H75.5L77 46Z', deep) + circle(80, 7, 1.5, deep) +
    path('M71 100L74 68H86L89 100Z', deep) + line('M76.4 52H83.6M75.6 62H84.4', light, 1);
  // The open gallery of slender columns linking the two towers.
  const gallery = rect(21, 97, 118, 27, dark) + times(20, (i) => lancet(22 + i * 5.85, 101, 4.4, 19, deep) + rect(20.4 + i * 5.85, 101, 1.6, 20, light)) +
    rect(19, 95.5, 122, 4.5, light) + times(24, (i) => rect(20.5 + i * 5, 96.8, 2.6, 1.9, deep)) + rect(19.5, 120.5, 121, 3, light);
  const sideBay = lancet(29, 129, 24, 32, deep) + lancets(31, 138, 8.6, 22, 2.8) + circle(41, 135, 3.4, dark) + circle(41, 135, 1.6, warm);
  const rose = circle(80, 142, 19.5, light) + circle(80, 142, 17.4, dark) + circle(80, 142, 16, warm) +
    beams(80, 142, 4, 16.6, 12, 0.07, dark) + line(times(12, (i) => {
      const a = (i * Math.PI) / 6;
      return `M80 142L${(80 + 16 * Math.cos(a)).toFixed(1)} ${(142 + 16 * Math.sin(a)).toFixed(1)}`;
    }), dark, 1.2) + `<circle cx="80" cy="142" r="9.4" fill="none" stroke="${dark}" stroke-width="1.4"/>` +
    circle(80, 142, 4.6, dark) + circle(80, 142, 3, '#FF9E7D');
  const kings = rect(21, 162, 118, 11.5, dark) + times(23, (i) => circle(24.4 + i * 5.05, 165.2, 1.2, light) + rect(23.2 + i * 5.05, 166.4, 2.4, 6, light)) +
    rect(19.5, 160.4, 121, 2.4, light) + rect(19.5, 172.4, 121, 2, light);
  // A portal: stepped archivolts, carved tympanum, two doors and their central pillar.
  const portal = (cx, w, top) => [[0, light], [3, deep], [5.4, stone], [7.8, dark]].map(([d, c]) =>
    lancet(cx - w / 2 + d, top + d * 1.1, w - 2 * d, 215 - top - d * 1.1, c)).join('') +
    path(`M${cx - w / 2 + 9} 196V194Q${cx - w / 2 + 11} ${top + 15} ${cx} ${top + 11.5}Q${cx + w / 2 - 11} ${top + 15} ${cx + w / 2 - 9} 194V196Z`, light) +
    rect(cx - w / 2 + 9.4, 197.5, w / 2 - 10.4, 17.5, '#8E3B4F') + rect(cx + 1, 197.5, w / 2 - 10.4, 17.5, '#8E3B4F');
  const people = [[36, 226, 1], [41, 227, 0.9]].map(([x, y, s]) =>
    group(`translate(${x} ${y}) scale(${s})`, circle(0, -11, 1.7, dark), path('M-2.4 0L-2-9H2L2.4 0Z', dark))).join('');
  return sky(['#5B5792', '#8C6FA8', '#C9839F', '#F2A48E', '#FFC79A'], 0, 180) +
    halo(80, 86, [[74, '#F7B493'], [56, '#FFCB97'], [38, '#FFE2A9'], [26, '#FFF4CF']]) +
    birds([[132, 14, 4], [142, 21, 3], [22, 12, 3]], '#4A3C70') + spire +
    rect(21, 100, 118, 115, stone) + mirror(80, tower) + gallery + mirror(80, sideBay) + rose + kings +
    portal(41, 33, 176) + portal(119, 33, 178) + portal(80, 41, 173.5) +
    mirror(80, rect(20, 124, 6, 91, light), rect(56, 124, 6, 91, light)) +
    rect(0, 214, 160, 22, '#4B3A6C') + path('M0 219H160V214H0Z', '#8E6890') + path('M44 236L68 219H92L116 236Z', '#6A4C82') + people +
    pigeon(70, 232, 0.62, { body: dark, wing: '#54407A', neck: dark, leg: dark, eye: warm }) +
    pigeon(116, 233, 0.7, { flip: true, body: dark, wing: '#54407A', neck: dark, leg: dark, eye: warm });
}

/* 2 — The pedestrian light: the green man and the pigeon stride in step. */
function greenMan() {
  const pale = { wall: '#C6C4DC', trim: '#D9D5E6', glass: '#A6A5C8', floors: 5, bays: 3 };
  const near = { wall: '#A9A8CB', trim: '#BFBCDA', glass: '#8786B2', rail: '#6E6E9E', balcony: [1, 4], floors: 5, bays: 2 };
  const iron = '#1D4A42';
  const walker = group('translate(80 131)', circle(1.6, -22, 5, '#4DF29B'),
    line('M0-12L-1 1', '#4DF29B', 8.5), line('M-1 2L7 11L8.5 21M-1 2L-7 11L-13 19', '#4DF29B', 5.4),
    line('M0-12L8.5-5L13-8M-1-12L-9-5L-8 2', '#4DF29B', 4.2));
  const stander = group('translate(80 74)', circle(0, -18, 4.8, '#8E3A3E'),
    path('M-7-11H7V3H4V20H-4V3H-7Z', '#8E3A3E'));
  return sky(['#A9BEDC', '#C9CFE4', '#EBD6DA', '#FBDFCB', '#FFEBCB'], 0, 190) +
    halo(118, 136, [[34, '#FFE9C2'], [22, '#FFF6DE']]) +
    mansard(-10, 62, 56, 22, { roof: '#8E93BB', edge: '#A9AECF', glass: '#7278A6', dormers: 3, brick: '#C9A3AC', pot: '#B88894', chimneys: [[18, 14, 8]] }) +
    facade(-10, 62, 56, 138, near) +
    mansard(112, 88, 60, 18, { roof: '#A7ABCD', edge: '#BFC2DD', glass: '#8D92BC', dormers: 4, brick: '#D3B5BD', pot: '#C39BA6', chimneys: [[34, 12, 7]] }) +
    facade(112, 88, 60, 110, pale) +
    rect(0, 196, 160, 40, '#7C80A4') + rect(0, 194, 160, 5, '#D8D3E0') +
    [[-14, 22], [28, 26], [73, 26], [118, 26], [160, 26]].map(([x, w], i) => poly([[x + 80 - (x + 80) * 0 - 70 + 6, 206], [x + w - 6 + 10, 206], [x + w + 8, 236], [x + 4 - (i ? 0 : 4), 236]], '#F4F8FA')).join('') +
    // pole, finial and collars
    rect(75.5, 14, 9, 222, iron) + rect(77, 14, 2, 222, '#3B7568') +
    path('M80 0C86 5 86 10 83 14H77C74 10 74 5 80 0ZM70 20C70 14 90 14 90 20L87 26H73Z', iron) + rect(72, 200, 16, 5, iron) + path('M70 236L73 206H87L90 236Z', iron) +
    // housing with its two lenses
    rect(45, 36, 70, 128, '#151A2B', 9) + rect(48, 39, 64, 122, '#262E47', 7) +
    circle(80, 72, 27, '#151A2B') + circle(80, 72, 24, '#3A2A3A') + stander +
    circle(80, 128, 30, '#1E6B57') + circle(80, 128, 27, '#0C2F2E') + walker +
    path('M52 62A29 29 0 0 1 108 62L105 64A26.5 26.5 0 0 0 55 64ZM50 119A31 31 0 0 1 110 119L107 121A28.5 28.5 0 0 0 53 121Z', '#0D111E') +
    pigeon(120, 220, 1.35);
}

/* 3 — The fire engine, its ladder reaching for the cat on the balcony. */
function fireEngine() {
  const [red, deep, chrome, dark] = ['#DE3226', '#A9211F', '#D5E0E6', '#232B45'];
  const wheel = (x) => circle(x, 210, 14, dark) + circle(x, 210, 7.4, chrome) + circle(x, 210, 3, '#8596A3') +
    times(6, (i) => circle(x + 5.2 * Math.cos(i * 1.047), 210 + 5.2 * Math.sin(i * 1.047), 0.9, dark));
  const rungs = (n, x0, y0, x1, y1, dx, dy) => line(times(n, (i) => {
    const t = (i + 0.5) / n;
    return `M${(x0 + (x1 - x0) * t).toFixed(1)} ${(y0 + (y1 - y0) * t).toFixed(1)}l${dx} ${dy}`;
  }), chrome, 1.7);
  const ladder = line('M40 146L112 71M48 153L120 78', '#93A6B4', 4.6) + rungs(15, 40, 146, 112, 71, 8, 7) + line('M40 146L112 71M48 153L120 78', chrome, 2.4) +
    line('M22 158L78 100M31 167L87 108', '#7F93A3', 5) + line('M22 158L78 100M31 167L87 108', '#F4F8FA', 2.6);
  const firefighter = group('translate(101 84) rotate(8)',
    line('M-7 14L-4 5M-1 14L2 5', dark, 4), path('M-6-7L5-7L5 7H-6Z', '#26345E'), rect(-6, 1, 11, 2.2, '#FFE14D'),
    line('M3-5L11-13', '#26345E', 3.8), circle(12, -14.2, 1.9, '#F2C19B'), circle(0, -11.6, 4, '#F2C19B'),
    path('M-6-11.6C-6-19 5-19 5-12.4L7-11.6Z', '#D9DEE4'), path('M-1.4-18.6L1.8-18.6L1-14L-1-14Z', '#FFC53D'));
  const wall = { wall: '#F3DFC4', trim: '#FFF1DB', glass: '#7FA3BF', floors: 3, bays: 2 };
  return sky(['#86BFE0', '#A5D1E8', '#C8E3EE', '#E9EEE9', '#FBEBD3'], 0, 200) +
    cloud(38, 44, 1.1, '#F4F8FA') + cloud(82, 26, 0.6, '#E4F1F6') + birds([[60, 62, 4], [70, 69, 3]], '#5B85A5') +
    mansard(-14, 116, 40, 14, { roof: '#8FA9BF', edge: '#A9C0D1', glass: '#6E8CA6', dormers: 2, brick: '#D49B85', pot: '#C27F69', chimneys: [[14, 10, 7]] }) +
    facade(-14, 116, 40, 84, { wall: '#DCD6CF', trim: '#E9E4DD', glass: '#9FB4C4', floors: 3, bays: 2 }) +
    mansard(116, 42, 62, 24, { roof: '#6F8CA8', edge: '#8FA9BF', glass: '#4D6B8A', dormers: 2, brick: '#CF8A70', pot: '#B96F56', chimneys: [[17, 16, 10]] }) +
    facade(116, 42, 62, 160, wall) +
    // the balcony and its reckless cat
    rect(110, 80, 54, 4, '#C9A983') + cat(127, 80, 0.9, dark, { eyes: '#FFC53D', collar: red }) +
    line(`M143 66H162${times(5, (i) => `M${144 + i * 4.4} 66V80`)}`, dark, 1.3) +
    rect(0, 200, 160, 36, '#8A93A8') + rect(0, 198, 160, 5, '#D9D4D0') + oval(76, 222, 78, 4, '#626C86') +
    ladder + firefighter +
    // body: shutters, reflective band, turntable, cab
    circle(35, 160, 11, '#7F93A3') + rect(20, 158, 30, 8, dark) +
    rect(5, 164, 98, 42, red, 3) + rect(5, 164, 98, 4, '#F2594A') + rect(5, 198, 98, 9, deep) +
    times(3, (i) => rect(12 + i * 29, 171, 25, 15, '#AEBCC6', 1.5) + line(times(4, (j) => `M${13 + i * 29} ${174 + j * 3.1}h23`), '#8A9BA8', 0.9)) +
    path('M103 206V150Q103 145 108 145H134C142 145 145 152 147 166L151 184V206Z', red) + path('M103 150Q103 145 108 145H134C137 145 139 146 140.6 148H103Z', '#F2594A') +
    path('M121 152H134C138 152 140 158 142 170H121Z', '#BFE6F2') + path('M108 152H117V170H108Z', '#BFE6F2') + path('M128 152L121 163V170L133 152Z', '#E9F7FB') +
    rect(5, 189, 146, 6, '#FFE14D') + times(13, (i) => path(`M${7 + i * 11.2} 195l3.4-6h4.4l-3.4 6Z`, red)) +
    rect(103, 198, 48, 8, deep) + rect(144, 199, 10, 7, chrome, 1.5) + circle(146.5, 184, 3.6, '#FFF4C7') + rect(119, 173, 5, 1.8, dark) +
    // blue light
    rect(112, 138, 15, 7.5, '#2E7BEA', 3) + line('M119.5 133V128M110 135L106.5 131.5M129 135L132.5 131.5', '#2E7BEA', 2) +
    rect(16, 204, 90, 6, dark) + wheel(34) + wheel(128) + rect(0, 232, 160, 4, '#6B758F');
}

/* 4 — A stone bridge over the Seine, and a barge with a clever captain. */
function seineBridge() {
  const water = ['#6FB1C4', '#4E95AE', '#8CC7D2'];
  const house = (x, w, h, wall, roof, bays, f = 4) => facade(x, 108 - h, w, h, { wall, trim: '#FFF0DA', glass: '#8C97AE', floors: f, bays }) +
    mansard(x, 108 - h, w, 12, { roof, edge: '#8FA2B8', glass: '#4C5F7C', dormers: bays, brick: '#D98D70', pot: '#C0705A', chimneys: [[w * 0.3, 8, 6]] });
  const stone = ['#E9C9A2', '#F8E2C0', '#C49C7C', '#9C7768'];
  const archAt = (cx) => path(`M${cx - 27} 178V158A27 25 0 0 1 ${cx + 27} 158V178Z`, stone[3]) +
    path(`M${cx - 21} 178V159A24 23.6 0 0 1 ${cx + 27} 159V178Z`, '#CBE4E4') + path(`M${cx - 21} 160V156Q${cx - 14} 149 ${cx - 7} 155Q${cx} 148 ${cx + 8} 154Q${cx + 17} 148 ${cx + 27} 156V160Z`, '#5D9B6A') +
    rect(cx - 21, 159, 48, 3, stone[1]) + rect(cx - 21, 162, 48, 16, water[2]) + line(`M${cx - 14} 167H${cx + 4}M${cx + 6} 171H${cx + 20}`, '#CBE4E4', 1.4) +
    line(times(11, (i) => {
      const a = Math.PI + ((i + 0.5) * Math.PI) / 11;
      const at = (r) => `${(cx + (27 + r) * Math.cos(a)).toFixed(1)} ${(158 + (25 + r) * Math.sin(a)).toFixed(1)}`;
      return `M${at(1)}L${at(6)}`;
    }), stone[2], 1.1);
  // Each pier: a rounded cutwater carrying a half-round balcony on its corbels.
  const pier = (x) => path(`M${x - 11} 178V138H${x + 11}V178Q${x} 185 ${x - 11} 178Z`, '#F2D7B0') + path(`M${x + 2} 138H${x + 11}V178Q${x + 7} 181 ${x + 2} 181.6Z`, stone[2]) +
    path(`M${x - 15} 126H${x + 15}C${x + 14} 134 ${x + 11} 137 ${x + 9} 141H${x - 9}C${x - 11} 137 ${x - 14} 134 ${x - 15} 126Z`, '#F2D7B0') + path(`M${x + 3} 126H${x + 15}C${x + 14} 134 ${x + 11} 137 ${x + 9} 141H${x + 3}Z`, stone[2]) + rect(x - 11, 140, 22, 2.4, stone[3]) +
    rect(x - 17, 122, 34, 4.6, stone[2]) + times(6, (i) => rect(x - 15.6 + i * 5.6, 123, 2.8, 3.6, stone[3])) + rect(x - 17, 111, 34, 11, stone[1]) + rect(x - 18, 109, 36, 3, '#FFF1DA');
  const ripple = (y, list, c, w = 2.2) => line(list.map(([x, l]) => `M${x} ${y}h${l}`).join(''), c, w);
  const barge = group('translate(0 0)',
    path('M10 207H146C151 207 153 203 154 200L157 201C156 212 150 219 142 219H20C13 219 10 213 10 207Z', '#243056') + path('M10 207H150L148 210.5H10.5Z', '#D93A2B') +
    rect(24, 190, 44, 17, '#F4F8FA') + rect(21, 187, 50, 4, '#1F6B4A') +
    circle(34, 198, 3.6, '#243056') + circle(46, 198, 3.6, '#243056') + circle(58, 198, 3.6, '#243056') + circle(34, 198, 2.2, '#FFE3A3') + circle(46, 198, 2.2, '#9FD0DB') + circle(58, 198, 2.2, '#9FD0DB') +
    rect(78, 176, 28, 31, '#B5563A') + rect(74, 172, 36, 5, '#F4F8FA') + rect(82, 181, 20, 14, '#D5EDF2') + pixel(90, 199, 0.86) + rect(80, 195, 24, 12, '#B5563A') + rect(80, 194, 24, 2, '#8D3E2B') +
    times(4, (i) => circle(117 + i * 6, 202 - (i % 2) * 2, 3.6, '#3C8A5B') + circle(117 + i * 6, 200 - (i % 2) * 2, 1.5, i % 2 ? '#FFC53D' : '#F27A86')) + rect(113, 203, 26, 4, '#8D3E2B') +
    line('M14 207V188', '#243056', 1.6) + path('M14 188H26V196H14Z', '#17408B') + rect(18, 188, 4, 8, '#F4F8FA') + path('M22 188H26V196H22Z', '#D93A2B'));
  return sky(['#8CC4E2', '#ACD6E8', '#D2E6E8', '#F6E6D2'], 0, 112) + cloud(30, 32, 0.9, '#F4F8FA') + cloud(118, 22, 1.2, '#F4F8FA') +
    house(-6, 34, 46, '#F2D3AE', '#6E86A3', 3) + house(28, 30, 52, '#F7E2C5', '#7F97B2', 2) + house(58, 38, 44, '#EFC8A5', '#6E86A3', 3) +
    house(96, 28, 54, '#F9E8CF', '#7F97B2', 2) + house(124, 42, 47, '#F0CFAA', '#6E86A3', 3) +
    [8, 44, 72, 112, 146].map((x, i) => circle(x, 104, 9, i % 2 ? '#5D9B6A' : '#4C8A60') + circle(x + 7, 107, 7, '#6FAE74')).join('') +
    rect(0, 150, 160, 86, water[0]) +
    path('M0 118Q80 112 160 118V176H0Z', stone[0]) + archAt(40) + archAt(120) + path('M0 115Q80 108 160 115V121Q80 114 0 121Z', stone[1]) +
    times(23, (i) => rect(3 + i * 7, 121, 3, 3, stone[2])) + pier(80) + pier(0) + pier(160) +
    lamp(80, 112, 30, '#1D4A42', '#FFE9AE') + lamp(6, 113, 28, '#1D4A42', '#FFE9AE') + lamp(154, 113, 28, '#1D4A42', '#FFE9AE') +
    path('M0 176Q40 171 80 180Q120 171 160 176V236H0Z', water[0]) +
    fade(0.55, path('M66 182H94L88 206H72ZM0 180H14L10 200H0ZM160 180H146L150 200H160Z', stone[0])) +
    ripple(186, [[22, 16], [104, 22]], water[2]) + ripple(192, [[2, 10], [118, 14]], water[2]) + barge +
    path('M4 220H150Q150 226 140 227H18Q6 226 4 220Z', '#33738F') + ripple(224, [[4, 18], [140, 16]], water[2]) + ripple(230, [[24, 26], [76, 40], [130, 20]], water[2]) + ripple(234, [[0, 20], [58, 14]], water[1]);
}

/* 5 — Sunrise between the towers of La Défense, over the Arc de Triomphe at the end of the avenue. */
function sunBetweenTowers() {
  const [vx, vy] = [80, 200]; // vanishing point of the avenue
  const random = seeded(77);
  // A tower: a front in the shade and, along the avenue, a side receding to the vanishing point.
  const tower = (x0, x1, x2, top, [front, side, pane, dimPane, glow], cols, rows) => {
    const slope = (vy - top) / (vx - x1);
    const [topB, foot] = [top + slope * (x2 - x1), 226 + ((vy - 226) / (vx - x1)) * (x2 - x1)];
    const f = warp([[x0, top], [x1, top], [x1, 226], [x0, 226]]);
    const s = warp([[x1, top], [x2, topB], [x2, foot], [x1, 226]]);
    const step = (226 - top) / rows;
    return poly([[x0, top], [x1, top], [x1, 226], [x0, 226]], front) + poly([[x1, top], [x2, topB], [x2, foot], [x1, 226]], side) +
      times(rows, (r) => times(cols, (c) => tile(f, (c + 0.14) / cols, (r + 0.2) / rows, (c + 0.86) / cols, (r + 0.78) / rows, random() > 0.82 ? '#9DBBDD' : pane)) +
        times(3, (c) => tile(s, (c + 0.12) / 3, (r + 0.2) / rows, (c + 0.9) / 3, (r + 0.78) / rows, Math.abs(top + step * r - 112) < 20 + 22 * random() + c * 14 ? glow : dimPane))) +
      tile(s, 0.95, 0, 1, 1, '#FFE9A6');
  };
  // The arch, against the light: attic, cornice, the great vault and its carved pillars.
  const [stone, edge, relief, inner] = ['#C99F8C', '#FFE8BC', '#A97E78', '#8C6470'];
  const arcade = rect(52, 150, 56, 56, stone) + rect(50.6, 147, 58.8, 4, edge) + times(12, (i) => circle(57.1 + i * 4.16, 154.4, 1.2, relief)) + rect(50, 158, 60, 3, edge) + rect(51, 161, 58, 4, relief) + rect(51, 161, 58, 1, stone) +
    path('M68 206V182A12 12 0 0 1 92 182V206Z', inner) + path('M71 206V183A9 9.4 0 0 1 89 183V206Z', '#FFF3C9') + line('M67 182A13 13 0 0 1 93 182', edge, 1.6) +
    mirror(80, rect(55, 168.6, 9.4, 7, relief) + rect(56.2, 169.8, 7, 4.6, stone) + path('M55.6 200C55 192 57 188 56.6 183C58 180 61.6 180 62.8 183C62.6 188 64.6 192 64 200Z', relief) + circle(59.7, 180, 1.8, relief) + rect(53.4, 178.6, 12.6, 1.4, edge) + rect(51, 201, 17, 5, edge)) + rect(52, 151, 1.4, 50, edge) + rect(106.6, 151, 1.4, 50, edge);
  const tree = (x, y, r) => line(`M${x} ${y}V${y + r * 1.9}`, '#1F4A4A', r * 0.2) + circle(x, y, r, '#2C6E5E') + circle(x + (x < vx ? 1 : -1) * r * 0.3, y - r * 0.25, r * 0.6, '#4C9270') + circle(x + (x < vx ? 1 : -1) * r * 0.62, y - r * 0.36, r * 0.24, '#CFE08A');
  const person = (x, y, s, c) => group(`translate(${x} ${y}) scale(${s})`, circle(0, -15, 2.4, c), path('M-3.2-4.6C-4-12-2-12.4 0-12.4S4-12 3.2-4.6Z', c), line('M-1.5-5L-2 0M1.5-5L2.4-.4', c, 2));
  return sky(['#7DBFE4', '#9ACDE6', '#BFDFE6', '#E6ECD6', '#FCEBB4', '#FFDF94'], -10, 210) + cloud(66, 34, 0.66, '#F4F8FA') + cloud(108, 58, 0.5, '#FBF6E4') +
    halo(80, 118, [[62, '#EDEFD2'], [46, '#FDF0BC'], [32, '#FFE68F']]) + rays(80, 118, 14, 58, 18, 0.12, '#FFF9DF', 0.17) + circle(80, 118, 18, '#FFFDF2') +
    tower(-8, 18, 42, -40, ['#4F78AE', '#6C93C2', '#7FA5D0', '#94B4D8', '#FFE08A'], 3, 17) + tower(172, 146, 120, 46, ['#43699F', '#5F86B8', '#7298C6', '#8AACD2', '#FFE08A'], 3, 12) +
    rect(0, 205, 160, 31, '#6F8DB5') + path('M56 205H104L150 236H10Z', '#FFE4A4') + path('M70 205H90L112 236H48Z', '#FFF5D2') + arcade +
    [[44, 194, 6], [36, 194, 8.4], [23, 193, 12], [116, 194, 6], [124, 194, 8.4], [137, 193, 12]].map((t) => tree(...t)).join('') +
    path('M63 232L70.4 210H73L69 234ZM96 226L90 208H92.4L100 226Z', '#D9B27E') + person(66, 232, 1.25, '#27406E') + person(98, 226, 1, '#27406E') + birds([[92, 78, 4], [84, 72, 3]], '#4A6FA0', 1.3);
}

/* 7 — The Eiffel Tower and the aerial métro. */
function aerialMetro() {
  const side = (x, w, h, wall) => facade(x, 200 - h, w, h, { wall, trim: '#FFF4DF', glass: '#7E9CBE', rail: '#4B6187', balcony: [1, 3], floors: 5, bays: 2 }) +
    mansard(x, 200 - h, w, 15, { roof: '#5C7FA6', edge: '#83A2C2', glass: '#3F5F86', dormers: 2, brick: '#D98D70', pot: '#C0705A', chimneys: [[w * 0.55, 9, 7]] });
  const iron = ['#1F5E54', '#2F7D6E', '#123F3C'];
  const car = (x) => rect(x, 155, 52, 25, '#F4F8FA', 4) + path(`M${x} 169H${x + 52}V177Q${x + 52} 180 ${x + 48} 180H${x + 4}Q${x} 180 ${x} 177Z`, '#35A37C') +
    [5, 30].map((d) => rect(x + d, 159.5, 9, 8.5, '#2B4A72', 1.5) + path(`M${x + d + 1} 167L${x + d + 6} 160.5h2.4l-5 7Z`, '#6D93B8')).join('') +
    [16.6, 41].map((d) => rect(x + d, 158, 8.6, 20, '#DDE7EC', 1) + rect(x + d + 1.2, 160, 2.6, 9, '#2B4A72') + rect(x + d + 4.8, 160, 2.6, 9, '#2B4A72')).join('') + rect(x + 2, 153, 48, 3, '#A7B6BF', 1.5);
  const column = (x) => path(`M${x - 4} 236V206L${x - 9} 197H${x + 9}L${x + 4} 206V236Z`, iron[0]) + rect(x - 1.6, 206, 2, 30, iron[1]) + rect(x - 6, 226, 12, 3, iron[2]);
  return sky(['#2F8FD3', '#4BA3DE', '#6FB9E8', '#9BD0EF', '#CBE6F2'], 0, 200) + cloud(22, 66, 1, '#F4F8FA') + cloud(134, 40, 1.15, '#F4F8FA') + cloud(118, 92, 0.65, '#E4F3F9') +
    eiffel(80, 177, 170, { iron: '#8A5A3C', shade: '#6B4230', light: '#C99263', stretch: 1.12 }) +
    side(-10, 34, 74, '#F5DDB8') + side(136, 36, 82, '#F5DDB8') + circle(30, 180, 12, '#3F8E5C') + circle(24, 174, 9, '#5BA86B') + circle(130, 180, 12, '#3F8E5C') + circle(137, 175, 8, '#5BA86B') +
    group('translate(0 14)', car(-22), car(32), car(86), rect(140, 155, 26, 25, '#F4F8FA'), rect(140, 169, 26, 11, '#35A37C'), rect(145, 159.5, 9, 8.5, '#2B4A72', 1.5),
    rect(0, 210, 160, 26, '#C9B79B'), rect(0, 210, 160, 8, '#A8937D'),
    rect(0, 181, 160, 17, iron[0]), line(times(14, (i) => `M${i * 12 - 4} 196L${i * 12 + 2} 184L${i * 12 + 8} 196`), iron[1], 1.6), rect(0, 180, 160, 3.4, iron[1]), rect(0, 195, 160, 3.4, iron[2]),
    path('M27 198H79V212Q72 201 53 201T27 212ZM81 198H133V212Q126 201 107 201T81 212Z', iron[2]), column(26), column(80), column(134)) +
    pigeon(108, 167, 0.8, { flip: true }) + pixel(108, 234, 0.6, { flip: true }) + birds([[46, 34, 4], [54, 41, 3]], '#1B4A78');
}

export const MORNING = { 1: notreDame, 2: greenMan, 3: fireEngine, 4: seineBridge, 5: sunBetweenTowers, 7: aerialMetro };
