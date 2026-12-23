// trumps-noon.js — trumps 8 to 14: high noon sliding into a golden afternoon.
import {
  rect, path, line, circle, oval, poly, group, fade, times, mirror, sky, cloud, birds, arch, crease, facade, mansard,
  lamp, pigeon, cat, pixel,
} from './trumps-kit.js';

// Suit signs centred on 0,0, about 18 high.
const SPADE = 'M0-9.5C10-1.5 9.6 5 5 5.6C2.8 5.8 1.4 4.6.9 3.2L2.8 9.4H-2.8L-.9 3.2C-1.4 4.6-2.8 5.8-5 5.6C-9.6 5-10-1.5 0-9.5Z';
const HEART = 'M0 9C-10 1-10-7.8-4.8-8.2C-2.2-8.4-.4-6.6 0-4.6C.4-6.6 2.2-8.4 4.8-8.2C10-7.8 10 1 0 9Z';
const DIAMOND = 'M0-10L7.6 0L0 10L-7.6 0Z';
const CLUB = 'M0-9.6A4.5 4.5 0 0 1 3.3-2A4.5 4.5 0 1 1 1 4.4L2.8 9.4H-2.8L-1 4.4A4.5 4.5 0 1 1-3.3-2A4.5 4.5 0 0 1 0-9.6Z';

/** Horse-chestnut leaf: seven leaflets around the stalk end (x, y). */
const chestnutLeaf = (x, y, s, turn, fill, vein) =>
  group(`translate(${x} ${y}) rotate(${turn}) scale(${s})`, [[-112, 0.55], [112, 0.55], [-74, 0.78], [74, 0.78], [-37, 0.94], [37, 0.94], [0, 1.05]].map(([a, k]) =>
    group(`rotate(${a}) scale(${k})`, path('M0 0C-2-8-8-17-6-25C-5-30 0-34 0-34C0-34 5-30 6-25C8-17 2-8 0 0Z', fill), line('M0-3V-28', vein, 1))).join(''));

/** The same leaf as one plain path, stalk end on 0,0: cheap enough to fill a whole tree. */
const LEAF = [[-105, 0.6], [105, 0.6], [-70, 0.82], [70, 0.82], [-35, 0.96], [35, 0.96], [0, 1.05]].map(([deg, k]) => {
  const [c, s] = [Math.cos((deg * Math.PI) / 180) * k, Math.sin((deg * Math.PI) / 180) * k];
  const at = (x, y) => `${(x * c - y * s).toFixed(1)} ${(x * s + y * c).toFixed(1)}`;
  return `M0 0C${at(-2, -8)} ${at(-9, -20)} ${at(0, -33)}C${at(9, -20)} ${at(2, -8)} 0 0Z`;
}).join('');

/** Upright chestnut blossom, base on (x, y). */
const candle = (x, y, s, pale, pink) =>
  group(`translate(${x} ${y}) scale(${s})`, line('M0 4V-26', '#A5CE7A', 2.4),
    [[-6, 0], [0, 2], [6, 0], [-4, -6], [3, -5.4], [7, -7], [-6.6, -9], [0, -11], [5, -13], [-4, -15], [1, -18], [4, -21], [-2.6, -22], [0, -27]].map(([a, b], i) =>
      circle(a, b, 3.5 - i * 0.12, i % 3 === 1 ? '#FFD3DA' : pale) + circle(a + 0.5, b + 0.4, 1.25, pink)).join(''));

/* 8 — The enamel street plaque: "Tarot street", spelled with the four suits. */
function streetPlaque() {
  const wall = ['#F6E6CA', '#E6CFAA', '#FFF5E1'];
  const [enamel, rim, white] = ['#17408B', '#1F6B4A', '#F4F8FA'];
  const joints = times(9, (r) => `M0 ${46 + r * 22}H160` + times(3, (i) => `M${(r % 2 ? 18 : 48) + i * 60} ${46 + r * 22}v22`));
  const leaves = [[150, 2, 0.9, 200, 0], [124, -4, 0.85, 175, 1], [96, -8, 0.7, 190, 0], [160, 30, 0.85, 235, 1], [138, 18, 0.95, 205, 2], [110, 6, 0.75, 160, 2], [6, -6, 0.75, 160, 1], [-4, 14, 0.8, 130, 0], [24, -10, 0.65, 190, 2]];
  const tones = [['#2F8A4E', '#1F6B4A'], ['#46A35A', '#2F8A4E'], ['#6BBF62', '#46A35A']];
  const shadows = leaves.map(([x, y, s, t]) => chestnutLeaf(x - 14, y + 22, s, t, wall[1], wall[1])).join('');
  const screw = (x, y) => circle(x, y, 2.6, '#C9D4DC') + line(`M${x - 1.4} ${y - 1}L${x + 1.4} ${y + 1}`, '#6E7F8E', 0.9);
  const plaque = path('M10 72H54C54 50 106 50 106 72H150Q153 72 153 75V139Q153 142 150 142H10Q7 142 7 139V75Q7 72 10 72Z', '#C9AF87') +
    path('M10 68H54C54 46 106 46 106 68H150Q153 68 153 71V135Q153 138 150 138H10Q7 138 7 135V71Q7 68 10 68Z', rim) +
    path('M12 72.5H58C58 51.5 102 51.5 102 72.5H148V133.5H12Z', white) + path('M13.6 74.1H59.8C59.8 53.4 100.2 53.4 100.2 74.1H146.4V131.9H13.6Z', enamel) +
    path('M13.6 74.1H59.8C59.8 53.4 100.2 53.4 100.2 74.1H146.4V88C100 82 50 90 13.6 104Z', '#2450A4') +
    [SPADE, HEART, DIAMOND, CLUB].map((d, i) => group(`translate(${32.5 + i * 31.7} 105) scale(1.32)`, path(d, white))).join('') +
    // the district number is a mouse head
    circle(74.4, 63.4, 4.4, white) + circle(85.6, 63.4, 4.4, white) + path('M73 69C73 63.6 87 63.6 87 69C87 73.4 82.6 76 80 78C77.4 76 73 73.4 73 69Z', white) + circle(77.4, 69.4, 1, enamel) + circle(82.6, 69.4, 1, enamel) +
    path('M118 74.1H128L106 131.9H96ZM132 74.1H135L113 131.9H110Z', '#FFFFFF', 'opacity=".13"') + screw(18.4, 79) + screw(141.6, 79) + screw(18.4, 127) + screw(141.6, 127);
  const geranium = (x, y, c) => circle(x, y, 4.6, c) + circle(x - 1.6, y - 1.6, 1.7, '#FF8F86');
  const shutter = (x) => rect(x, 164, 24, 58, '#6FA3C4') + rect(x + 2.5, 167, 19, 24, '#4F86AC') + rect(x + 2.5, 194, 19, 25, '#4F86AC') + line(times(6, (i) => `M${x + 4} ${170 + i * 3.6}h16M${x + 4} ${197 + i * 3.8}h16`), '#8FBDD8', 1.2);
  return rect(0, 0, 160, 236, wall[0]) + line(joints, wall[1], 1.5) +
    [[0, 90, 18, 22], [108, 156, 60, 22], [48, 134, 60, 22]].map(([x, y, w, h]) => rect(x + 0.8, y + 0.8, w - 1.6, h - 1.6, wall[2])).join('') +
    shadows +
    rect(0, 0, 160, 34, '#2C93DB') + rect(0, 18, 160, 16, '#4DA8E4') + rect(0, 30, 160, 5, wall[2]) + rect(0, 35, 160, 6, wall[1]) + rect(0, 41, 160, 3, '#CDB28A') + times(16, (i) => rect(3 + i * 10, 35, 5, 6, wall[2])) +
    plaque +
    // window, flower box and the cat enjoying the sun
    rect(46, 154, 68, 7, wall[2]) + rect(50, 161, 60, 66, wall[1]) + arch(54, 162, 52, 66, '#2B4A72') + path('M54 190V186Q56 164 78 162C74 176 66 190 56 196H54ZM106 190V186Q104 164 82 162C86 176 94 190 104 196H106Z', white) +
    shutter(24) + shutter(112) +
    cat(80, 214, 1.12, '#F0883E', { eyes: '#17408B', collar: '#17408B' }) + path('M77.6 193.4L80 195.4L82.4 193.4Z', '#FFD9C2') +
    rect(38, 217, 84, 13, '#B5563A') + rect(36, 215, 88, 4, '#CE6E4C') + rect(38, 229, 84, 3, '#8D3E2B') +
    [42, 50, 58, 98, 106, 114, 120].map((x, i) => circle(x, 214 - (i % 2) * 2, 5.4, i % 2 ? '#46A35A' : '#2F8A4E')).join('') +
    [[42, 208], [52, 205], [60, 210], [100, 209], [109, 205], [118, 209]].map(([x, y], i) => geranium(x, y, i % 2 ? '#F0577A' : '#D93A2B')).join('') +
    leaves.map(([x, y, s, t, c]) => chestnutLeaf(x, y, s, t, ...tones[c])).join('') + pigeon(36, 68, 0.95);
}

/* 10 — The Louvre: pyramid in front of the Pavillon de l'Horloge. */
function louvre() {
  const s = ['#F4DDB6', '#FFF1D6', '#D8B88C', '#6F88A6', '#A98A66'];
  const roof = ['#56779B', '#7C9BBB', '#39587C'];
  const wing = rect(-4, 104, 62, 96, s[0]) + poly([[-6, 104], [-2, 84], [58, 84], [58, 104]], roof[0]) + rect(-6, 82, 64, 3, roof[1]) + rect(-6, 101, 64, 5, s[1]) + rect(-6, 132, 64, 3.4, s[1]) + rect(-6, 163, 64, 4, s[1]) +
    times(4, (i) => { const x = 1 + i * 14.4; return rect(x - 0.6, 87, 8.4, 14, s[1], 3) + circle(x + 3.6, 93.4, 2.7, roof[2]) + path(`M${x - 1.6} 113L${x + 3.8} 109L${x + 9.2} 113Z`, s[1]) + rect(x, 113, 7.6, 17, s[3]) + rect(x, 139, 7.6, 21, s[3]) + rect(x - 1.2, 137, 10, 2.4, s[1]) + arch(x - 1.4, 171, 10.4, 30, s[4]); }) +
    times(5, (i) => rect(-4.6 + i * 14.4, 106, 2.6, 26, s[2]) + rect(-4.6 + i * 14.4, 135.4, 2.6, 28, s[2]));
  const pavilion = rect(54, 82, 52, 118, s[0]) + path('M52 82C54 66 58 52 63 44H97C102 52 106 66 108 82Z', roof[0]) + path('M52 82C54 66 58 52 63 44H72C68 54 65 68 64 82Z', roof[1]) + path('M90 44H97C102 52 106 66 108 82H98C97 68 94 54 90 44Z', roof[2]) + rect(60, 41, 40, 4.4, s[1]) + rect(64, 37, 32, 4, roof[2]) +
    line('M80 37V22', roof[2], 1.4) + path('M80 22H93L90 25.4L93 29H80Z', '#17408B') + path('M84.4 22H88.8V29H84.4Z', '#F4F8FA') + path('M88.8 22H93L90 25.4L93 29H88.8Z', '#D93A2B') +
    path('M66 82V68Q66 58 80 58T94 68V82Z', s[1]) + circle(80, 71, 7.6, s[2]) + circle(80, 71, 6, '#F4F8FA') + line('M80 71V66.8M80 71L83 72.6', '#1B2A4A', 1.3) +
    rect(50, 80, 60, 5, s[1]) + path('M54 98L80 86L106 98Z', s[2]) + path('M59 96.6L80 87.8L101 96.6Z', s[1]) + rect(52, 97, 56, 4, s[1]) +
    [58, 74.5, 91].map((x) => arch(x, 105, 11, 26, s[3]) + arch(x, 140, 11, 24, s[3])).join('') + [54, 70.4, 87, 103].map((x) => rect(x, 101, 3, 34, s[2]) + rect(x, 137, 3, 30, s[2])).join('') + rect(52, 133, 56, 4, s[1]) + rect(52, 165, 56, 4, s[1]);
  const [A, L, M, R] = [[80, 106], [10, 204], [92, 212], [150, 204]];
  const mix = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
  const pt = (p) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`;
  const mesh = (B, C, n) => times(n - 1, (i) => { const t = (i + 1) / n; return `M${pt(mix(B, C, t))}L${pt(mix(C, A, 1 - t))}M${pt(mix(B, C, t))}L${pt(mix(B, A, t))}`; });
  const pyramid = fade(0.86, poly([A, L, M], '#8FD0EA') + poly([A, M, R], '#4E9CC8')) + fade(0.75, poly([A, mix(A, L, 0.62), mix(A, M, 0.42)], '#D6F0F8') + poly([mix(L, M, 0.2), mix(L, M, 0.42), mix(A, M, 0.7), mix(A, M, 0.55)], '#BFE6F4')) +
    line(mesh(L, M, 9), '#F4F8FA', 0.9) + line(mesh(M, R, 8), '#BFE3F2', 0.8) + line(`M${pt(L)}L${pt(A)}L${pt(R)}M${pt(A)}L${pt(M)}`, '#F4F8FA', 1.9) + line(`M${pt(L)}L${pt(M)}L${pt(R)}`, '#39587C', 2) +
    rect(38, 190, 21, 18.4, '#2A4A70') + rect(39.4, 191.6, 8.4, 16, '#BFE6F4') + rect(49.2, 191.6, 8.4, 16.4, '#8FC4DC');
  const visitor = (x, y, c, h) => group(`translate(${x} ${y})`, circle(0, -12.6, 2.2, h), path('M-3-2C-3.4-9-2-10.4 0-10.4S3.4-9 3-2L2 0H-2Z', c));
  return sky(['#1C7BCB', '#3190DA', '#55A8E4', '#86C3EE', '#BFE0F2'], 0, 130) + cloud(26, 52, 1.2, '#F4F8FA') + cloud(136, 36, 0.95, '#F4F8FA') + cloud(130, 74, 0.7, '#DDEFF8') +
    mirror(80, wing) + pavilion + rect(0, 198, 160, 38, '#EAD3AE') + rect(0, 197, 160, 3, s[2]) + pyramid +
    // granite basins mirroring the glass
    path('M0 214L92 220L160 213V236H0Z', '#D2B68E') + path('M0 217L88 223L70 236H0Z', '#4E9CC8') + path('M98 223L160 217V236H122Z', '#3C86B4') + path('M12 219L62 236H84L88 223Z', '#8FD0EA') + path('M98 223L124 236H146L150 218Z', '#6DB4D8') + line('M8 226H26M30 231H52M128 229H140', '#D6F0F8', 1.3) +
    visitor(22, 212, '#D93A2B', '#7B4A35') + visitor(28.6, 213, '#1F6B4A', '#F2C19B') + visitor(138, 212, '#FFC53D', '#5A3A2C') + pixel(101, 221, 0.6);
}

/* 11 — The dome of the Institut, seen over a bookseller's box on the quay. */
function institut() {
  const s = ['#F3D7A9', '#FFECC9', '#D3AE7E', '#6B7F9E'];
  const [slate, pale, night, gold] = ['#5E7C9E', '#86A3C0', '#3F5B7E', '#F6BE3B'];
  const dome = path('M42 106C42 74 58 56 80 56S118 74 118 106Z', slate) + path('M42 106C42 74 58 56 80 56C64 62 56 82 56 106Z', pale) + path('M118 106C118 74 102 56 80 56C96 62 104 82 104 106Z', night) +
    line('M80 57V106M80 57C68 64 64 84 63 106M80 57C92 64 96 84 97 106M78 56.6C60 62 51 82 49.6 106M82 56.6C100 62 109 82 110.4 106', gold, 1.7) + [57, 80, 103].map((x) => oval(x, 92, 3.8, 5.4, s[1]) + oval(x, 92, 2.4, 3.8, night)).join('') +
    // lantern
    rect(67, 53, 26, 4, s[1]) + rect(70, 36, 20, 17, s[0]) + [71.6, 77.8, 84].map((x) => arch(x, 39, 4.4, 14, night)).join('') + rect(68, 33, 24, 3.4, s[1]) + path('M70 33C70 24 76 21 80 20S90 24 90 33Z', slate) + path('M70 33C70 24 76 21 80 20C76 24 75 28 75 33Z', pale) + circle(80, 18.4, 2.4, gold) + line('M80 16V7M77 10.6H83', gold, 1.5);
  const drum = rect(44, 106, 72, 26, s[0]) + rect(98, 106, 18, 26, s[2]) + rect(40, 103, 80, 4.4, s[1]) + times(5, (i) => arch(49 + i * 13.4, 111, 8, 18, s[3])) + times(6, (i) => rect(44.4 + i * 13.4, 107, 3, 25, s[1])) + rect(41, 130, 78, 4, s[1]);
  const portico = path('M38 146L80 128L122 146Z', s[2]) + path('M44 144.6L80 130.6L116 144.6Z', s[0]) + circle(80, 139.6, 3.6, gold) + line('M70 142.4H75M85 142.4H90', gold, 1.4) + rect(37, 145, 86, 5, s[1]) + rect(40, 150, 80, 7, s[0]) + rect(40, 156, 80, 2.4, s[2]) + rect(42, 158, 76, 50, '#A98459') +
    arch(70, 168, 20, 42, '#4A3A44') + rect(52, 168, 11, 16, s[3]) + rect(97, 168, 11, 16, s[3]) + [42, 62.6, 91.4, 112].map((x) => rect(x - 1.4, 158, 8.8, 3.6, s[1]) + rect(x, 161, 6, 45, s[1]) + rect(x + 3.8, 161, 2.2, 45, s[2]) + rect(x - 1.4, 204, 8.8, 4, s[1])).join('');
  const wing = path('M38 158Q22 162 16 170V208H38Z', s[0]) + path('M38 156Q22 160 16 168V172Q22 164 38 160Z', s[1]) + [[31, 168, 4.6], [22, 171, 4]].map(([x, y, w]) => rect(x, y, w, 12, s[3]) + rect(x, y + 17, w, 16, s[3])).join('') +
    rect(-6, 146, 24, 62, s[0]) + rect(12, 146, 6, 62, s[2]) + rect(-8, 143, 28, 4.6, s[1]) + path('M-8 143L-4 124H13L20 143Z', slate) + path('M13 124L20 143H12L8 124Z', night) + rect(-6, 122, 20, 3, pale) + rect(0, 153, 8, 18, s[3]) + rect(0, 178, 8, 20, s[3]) + rect(-2, 151, 12, 2.4, s[1]) + rect(-2, 174, 20, 2.6, s[1]);
  const book = (x, h, w, c) => rect(x, 217 - h, w, h, c) + rect(x, 217 - h + 2, w, 1.4, '#FFECC9');
  const box = rect(8, 214, 82, 22, '#1F6B4A') + path('M4 192L10 189H88L94 192V196H4Z', '#2F8A5E') + rect(9, 196, 80, 20, '#123F33') + [[13, 13, 4, '#D93A2B'], [18, 15, 5, '#FFC53D'], [24, 12, 4, '#4E9CC8'], [29, 14, 3.4, '#F4F8FA'], [33.4, 13, 5, '#B5563A'], [39.4, 15, 4, '#17408B'], [66, 14, 4, '#D93A2B'], [71, 12, 5, '#F4F8FA'], [77, 15, 4, '#FFC53D'], [82, 13, 4, '#4E9CC8']].map((b) => book(...b)).join('') +
    pixel(52, 217, 0.92) + rect(6, 215, 86, 4, '#2F8A5E') + rect(24, 222, 12, 9, '#F4F8FA') + rect(27, 224, 6, 5, '#D93A2B') + rect(60, 222, 12, 9, '#F4F8FA') + rect(63, 224, 6, 5, '#17408B');
  return sky(['#2A8ACF', '#479EDB', '#70B7E5', '#A3D2EC', '#D8E9E6', '#F7EBCF'], 0, 200) + cloud(24, 72, 1.1, '#F4F8FA') + cloud(140, 50, 1.15, '#F4F8FA') + birds([[36, 34, 4], [45, 28, 3]], '#1B4A78') +
    mirror(80, wing) + drum + dome + portico + rect(0, 206, 160, 30, '#DDBf91'.toUpperCase()) + rect(0, 206, 160, 4, s[1]) + rect(0, 210, 160, 3, s[2]) + lamp(140, 236, 66, '#1D4A42', '#FFE9AE') + box + pigeon(116, 232, 0.95, { flip: true });
}

/* 12 — A horse chestnut in flower on a small square, with its bench and its poster column. */
function chestnut() {
  const greens = ['#1D6243', '#2B7F49', '#46A052', '#73BE60', '#A4D67A'];
  const crown = [[80, 104, 42, 0], [34, 100, 27, 0], [127, 100, 27, 0], [44, 66, 29, 0], [114, 66, 31, 0], [79, 44, 31, 0], [54, 122, 20, 0], [108, 122, 20, 0],
    [76, 92, 35, 1], [31, 94, 21, 1], [122, 93, 22, 1], [42, 61, 23, 1], [110, 60, 25, 1], [77, 39, 25, 1], [66, 74, 20, 2], [98, 80, 15, 2], [28, 88, 13, 2], [37, 55, 14, 2], [104, 53, 15, 2], [72, 33, 16, 2]];
  // Clusters of seven-fingered leaves; the light comes from the upper left.
  const leaves = [[70, 24, 3], [92, 40, 2], [54, 40, 3], [34, 48, 3], [22, 66, 2], [52, 62, 3], [104, 42, 3], [124, 58, 2], [84, 62, 3], [70, 82, 3], [102, 74, 2], [136, 78, 1], [20, 86, 3], [40, 84, 2],
    [52, 104, 2], [86, 98, 2], [114, 96, 2], [138, 102, 1], [28, 110, 1], [68, 120, 1], [98, 122, 1], [120, 118, 1], [46, 128, 1]];
  const candles = [[79, 28, 0.7], [44, 52, 0.7], [112, 50, 0.7], [64, 66, 0.78], [94, 72, 0.76], [128, 82, 0.68], [26, 90, 0.68], [48, 100, 0.76], [80, 106, 0.8], [110, 108, 0.72]];
  const wall = (c) => ({ wall: c, trim: '#FFF3D8', glass: '#9FB6C8', floors: 5, bays: 3 });
  const roof = { roof: '#7D9ABA', edge: '#A2BAD2', glass: '#5B7A9C', dormers: 3, brick: '#D98D70', pot: '#C0705A' };
  const slat = (y) => rect(18, y, 54, 4, '#2F8A5E') + rect(18, y + 2.8, 54, 1.2, '#1F6B4A');
  const bench = line('M25 190V230M65 190V230', '#123F33', 3) + slat(191) + slat(197.6) + slat(204.2) + rect(15, 212, 60, 4.6, '#3A9A6B') + rect(15, 215.4, 60, 1.6, '#1F6B4A');
  // Morris column: shows without words on its posters.
  const [iron, ironL] = ['#1D4A42', '#2F7565'];
  const morris = group('translate(140 220)',
    rect(-11, -4, 22, 5, iron) + rect(-9.4, -50, 18.8, 47, ironL) + rect(3, -50, 6.4, 47, iron) + rect(-8, -47, 8.6, 17, '#D93A2B') + circle(-3.7, -38.4, 3, '#FFC53D') + rect(1.8, -47, 6.6, 17, '#FFE3A3') + path('M2.4-32L5-43L7.8-32Z', '#17408B') +
    rect(-8, -27, 6.6, 20, '#FFC53D') + path('M-7.4-9C-7-16-6-20-4.6-20S-2-16-2-9Z', '#1B2A4A') + rect(-0.2, -27, 8.6, 20, '#17408B') + circle(4.2, -17, 2.8, '#F4F8FA'),
    rect(-12, -54, 24, 4.4, iron) + path('M-10-54C-9-64-4-66 0-67C4-66 9-64 10-54Z', ironL) + path('M2-66.4C6-65 9-63 10-54H3Z', iron) + times(6, (i) => circle(-10 + i * 4, -54.6, 1.5, ironL)) + path('M-1.4-66.4L0-73L1.4-66.4Z', iron));
  return sky(['#3D9BD6', '#62B0E0', '#92CAE9', '#C6E2E6', '#F6ECCB'], 0, 200) + cloud(144, 24, 0.8, '#F4F8FA') + cloud(12, 34, 0.8, '#F4F8FA') +
    facade(-8, 112, 50, 86, wall('#F6D9A8')) + mansard(-8, 112, 50, 16, { ...roof, chimneys: [[10, 10, 7]] }) +
    facade(118, 122, 50, 76, wall('#F9E2B9')) + mansard(118, 122, 50, 15, { ...roof, chimneys: [[30, 10, 7]] }) +
    facade(42, 132, 76, 66, { ...wall('#F2CF9A'), bays: 5, floors: 4 }) + rect(0, 196, 160, 40, '#EBCF9A') + rect(0, 190, 160, 8, '#5DA657') + times(20, (i) => circle(4 + i * 8, 191, 5, i % 2 ? '#4BA557' : '#5DB062')) + morris +
    oval(86, 219, 60, 12, '#CFA873') + oval(56, 226, 24, 3, '#CFA873') + oval(64, 216, 15, 3, '#F4DFB2') + oval(112, 222, 18, 3.4, '#F4DFB2') +
    path('M72 220C77 206 77 178 74 152L54 124L60 120L76 140L78 112H88L90 138L106 118L111 123L94 152C91 178 93 206 102 220C97 217 93 219 88 222C82 218 77 219 72 220Z', '#7A4B34') + path('M72 220C77 206 77 178 74 152L76 140L78 112H82C81 150 84 190 81 219C77 219 75 219 72 220Z', '#A56B48') + crease(86, 156, 88, 212, 1, 0, '#5C3626') +
    crown.map(([x, y, r, c]) => circle(x, y, r, greens[c])).join('') + leaves.map(([x, y, c], i) => path(LEAF, greens[c], `transform="translate(${x} ${y}) rotate(${(i * 47) % 70 - 35}) scale(.4)"`)).join('') +
    candles.map(([x, y, s]) => candle(x, y, s, '#FFF1EA', '#F27A96')).join('') +
    bench + cat(52, 212.6, 0.92, '#1B2A4A', { eyes: '#FFC53D', flip: true }) + pigeon(116, 230, 0.95, { flip: true }) + [[96, 229], [84, 216], [40, 232], [80, 232], [134, 232], [126, 214]].map(([x, y]) => oval(x, y, 1.9, 1.2, '#F27A96')).join('');
}

/* 13 — The greengrocer's stall. */
function fruitStall() {
  const [wood, plank, deep, night] = ['#C98A52', '#E0A768', '#8E5836', '#3A2A3A'];
  const stripes = times(8, (i) => {
    const at = (k) => 12 + k * 17;
    const bt = (k) => -4 + k * 21;
    const c = i % 2 ? '#F4F8FA' : '#1F8A57';
    const c2 = i % 2 ? '#D3DEE4' : '#166B45';
    return poly([[at(i), 20], [at(i + 1), 20], [bt(i + 1), 62], [bt(i), 62]], c) + path(`M${bt(i)} 61.5V68A10.5 9 0 0 0 ${bt(i + 1)} 68V61.5Z`, c2);
  });
  const fill = (x, y, w, rows, cols, item) => times(rows, (r) => times(cols, (c) => item(x + (c + 0.5 + (r % 2 ? 0.25 : -0.05)) * (w / (cols + 0.2)), y + r * 7.2, c, r)));
  const ball = (r, c, hi, leaf) => (x, y) => circle(x, y, r, c) + circle(x - r * 0.3, y - r * 0.35, r * 0.34, hi) + (leaf ? line(`M${x.toFixed(1)} ${(y - r * 0.7).toFixed(1)}l1.4-2`, leaf, 1.3) : '');
  const berry = (x, y) => path(`M${(x - 3.6).toFixed(1)} ${y - 2}C${(x - 3).toFixed(1)} ${y - 4.4} ${(x + 3).toFixed(1)} ${y - 4.4} ${(x + 3.6).toFixed(1)} ${y - 2}C${(x + 3.4).toFixed(1)} ${y + 2} ${(x + 1).toFixed(1)} ${y + 4} ${x.toFixed(1)} ${y + 4.4}C${(x - 1).toFixed(1)} ${y + 4} ${(x - 3.4).toFixed(1)} ${y + 2} ${(x - 3.6).toFixed(1)} ${y - 2}Z`, '#E8344A') + path(`M${(x - 2.6).toFixed(1)} ${y - 3.6}h5.2l-2.6 2.4Z`, '#3FA055');
  const lemon = (x, y) => oval(x, y, 5, 3.9, '#FFD93B') + oval(x + 4.6, y, 1.3, 1.1, '#F0BE1E') + oval(x - 1.4, y - 1.4, 1.7, 0.9, '#FFF3A8');
  const aubergine = (x, y) => group(`translate(${x.toFixed(1)} ${y}) rotate(24)`, oval(0, 0.6, 3.6, 6.6, '#5B2E72'), oval(-1.2, 0, 0.9, 3, '#8E5BA8'), path('M-3-4.4C-2-7 2-7 3-4.4L0-3.4Z', '#3FA055'), line('M0-6.4V-8.6', '#3FA055', 1.5));
  const melon = (x, y) => path(`M${(x - 8).toFixed(1)} ${y - 2}A8 8 0 0 0 ${(x + 8).toFixed(1)} ${y - 2}Z`, '#2F8A4E') + path(`M${(x - 6.6).toFixed(1)} ${y - 2}A6.6 6.6 0 0 0 ${(x + 6.6).toFixed(1)} ${y - 2}Z`, '#F6F3D8') + path(`M${(x - 5.8).toFixed(1)} ${y - 2}A5.8 5.8 0 0 0 ${(x + 5.8).toFixed(1)} ${y - 2}Z`, '#F0525E') + circle(x - 2, y + 0.4, 0.7, night) + circle(x + 2, y + 0.4, 0.7, night) + circle(x, y + 2.2, 0.7, night);
  const crate = (x, y, w, inside, dots) => rect(x, y, w, 27, inside) + dots + rect(x - 0.6, y + 23, w + 1.2, 11, wood) + rect(x - 0.6, y + 23, w + 1.2, 3.4, plank) + line(`M${x + 3} ${y + 30.6}H${x + w - 3}`, deep, 1);
  const tag = (x, y, c) => line(`M${x} ${y}V${y + 9}`, deep, 1.2) + rect(x - 5.6, y - 7, 11.2, 8.6, '#F4F8FA', 1.4) + rect(x - 3.4, y - 4.6, 6.8, 1.8, c) + rect(x - 3.4, y - 1.8, 4, 1.4, c);
  const bananas = group('translate(37 78)', line('M0-6V0', deep, 1.6), [-34, -12, 12, 34].map((a) => group(`rotate(${a})`, path('M-2.4-1C-4.6 8-3.4 16 1 21C3.4 16 3.6 6 2.4-1Z', '#FFD02E'), path('M-.6 2C-1.6 9-.6 14 1 17C1.4 12 1 7 .6 2Z', '#FFE88A'))).join(''));
  const garlic = (x, y) => line(`M${x} ${y - 6}V${y + 28}`, '#C9A97A', 1.6) + times(4, (i) => path(`M${x - 4 + (i % 2) * 0.8} ${y + 4 + i * 7}C${x - 5} ${y + 9 + i * 7} ${x + 5} ${y + 9 + i * 7} ${x + 4} ${y + 4 + i * 7}C${x + 2} ${y + 1.6 + i * 7} ${x + 0.6} ${y + i * 7} ${x} ${y - 1.6 + i * 7}C${x - 0.6} ${y + i * 7} ${x - 2} ${y + 1.6 + i * 7} ${x - 4} ${y + 4 + i * 7}Z`, '#F8EFE4'));
  const scale = group('translate(80 73)', line('M0-10V4', '#A7B6BF', 1.6), circle(0, 9, 8.4, '#D93A2B'), circle(0, 9, 6.4, '#F4F8FA'), line('M0 9L3.4 5', night, 1.5), line('M-11 28L0 18L11 28', '#A7B6BF', 1.2), path('M-13 28H13C11 35-11 35-13 28Z', '#C9D4DC'), circle(-4, 26, 3.8, '#F28A2E'), circle(3, 26, 3.8, '#F28A2E'), circle(0, 22, 3.6, '#FFA64A'));
  return rect(0, 0, 160, 236, '#E8C694') + rect(0, 0, 160, 10, '#F6DDB0') + rect(0, 9, 160, 13, '#14533C') + rect(0, 9, 160, 2.4, '#C99A2E') + rect(0, 19.6, 160, 2.4, '#C99A2E') +
    rect(0, 60, 160, 64, night) + rect(0, 92, 160, 32, '#543A44') + rect(0, 96, 160, 3, deep) +
    [[8, '#D93A2B'], [18, '#F28A2E'], [54, '#8FB84A'], [106, '#F28A2E'], [116, '#D93A2B'], [150, '#8FB84A']].map(([x, c]) => rect(x - 4, 84, 8, 12, c, 2) + rect(x - 4.4, 81.6, 8.8, 3, '#F4F8FA', 1)).join('') +
    bananas + scale + garlic(124, 76) + garlic(135, 74) + stripes + path('M0 68L160 68V74Q80 80 0 74Z', night, 'opacity=".28"') +
    // three tiers, back to front
    crate(3, 112, 48, '#B58A1E', fill(5, 118, 44, 3, 4, lemon)) + crate(56, 112, 48, '#C4621A', fill(57, 118, 46, 3, 4, ball(5.2, '#F78A1F', '#FFC078', '#3FA055'))) + crate(109, 112, 48, '#4E7A2B', fill(110, 118, 46, 3, 4, ball(5.2, '#A5CE4A', '#DDF09A', '#8E5836'))) +
    rect(0, 145, 160, 4, deep) +
    crate(1, 148, 50, '#8E1F33', fill(2, 154, 48, 3, 6, berry)) + crate(55, 148, 50, '#2F6B35', fill(59, 156, 44, 2, 3, (x, y, c, r) => melon(x - (r ? 2 : 0), y + r * 4 - 1))) + crate(109, 148, 50, '#A83228', fill(110, 154, 48, 3, 5, ball(4.7, '#E9432F', '#FF9A85', '#2F8A4E'))) +
    rect(0, 181, 160, 4, deep) +
    crate(-3, 184, 54, '#3B1F4E', fill(-1, 191, 52, 2, 6, (x, y, c, r) => aubergine(x, y + r * 4))) + crate(55, 184, 50, '#6B2440', fill(56, 190, 48, 3, 6, ball(4.1, '#8E2C5C', '#D06A9A'))) + crate(109, 184, 54, '#B5652A', fill(110, 190, 50, 3, 5, ball(4.9, '#FFA04D', '#FFD9A6', '#3FA055'))) +
    tag(27, 134, '#D93A2B') + tag(80, 134, '#D93A2B') + tag(133, 134, '#D93A2B') + tag(27, 170, '#17408B') + tag(80, 170, '#17408B') + tag(133, 170, '#17408B') +
    rect(0, 218, 160, 18, '#B8A08A') + rect(0, 218, 160, 3, '#7D6552') + rect(0, 227, 160, 1.2, '#9F8873') + pixel(86, 233, 0.92) + circle(103, 229.4, 3.6, '#D9213A') + circle(101.8, 228.2, 1.1, '#FF9AA0') + line('M103 226C104 222 107 220 110 220', '#3FA055', 1.2) + pigeon(28, 233, 0.8);
}

/* 14 — A table on the terrace. */
function terrace() {
  const wall = (c, f, b) => ({ wall: c, trim: '#FFEBC4', glass: '#7F93AE', rail: '#5E6480', balcony: [1], floors: f, bays: b, shutters: '#A8B9BE' });
  const roof = { roof: '#7088A6', edge: '#9AAFC6', glass: '#FFE0A0', brick: '#CF7E5E', pot: '#B5613F' };
  const parasol = path('M80 18C46 24 16 48 4 78Q17 70 30 79Q46 70 62 80Q80 71 98 80Q114 70 130 79Q143 70 156 78C144 48 114 24 80 18Z', '#D93A2B') + path('M80 18C60 28 40 50 30 79Q46 70 62 80C64 54 70 32 80 18ZM80 18C90 32 96 54 98 80Q114 70 130 79C120 50 100 28 80 18Z', '#FFF6E6') +
    path('M80 18C46 24 16 48 4 78Q17 70 30 79C32 73 35 67 38 61C26 62 16 66 10 69C24 45 50 26 80 18Z', '#B32A20') + path('M4 78Q17 70 30 79V85Q17 76 4 84ZM62 80Q80 71 98 80V86Q80 77 62 86ZM130 79Q143 70 156 78V84Q143 76 130 85Z', '#A8241C') + path('M30 79Q46 70 62 80V86Q46 76 30 85ZM98 80Q114 70 130 79V85Q114 76 98 86Z', '#E9D3B6') + circle(80, 17, 3, '#8E5836');
  const chair = (weave) => path('M10 236V196C10 150 16 136 32 136S54 150 54 196V236H48V200H16V236Z', '#B9743C') + path('M16 196C16 154 20 142 32 142S48 154 48 196Z', '#FFF1D6') +
    times(6, (r) => times(5, (c) => ((r + c) % 2 ? '' : rect(18.4 + c * 5.6 + (r === 0 ? 0.6 : 0), 149 + r * 7.6, 5, 6.8, weave, 1)))) + path('M12 194H52V203H12Z', '#D98F4E') + path('M16 212H48V215H16Z', '#8E5836') + line('M13 194C13 154 18 139 32 139S51 154 51 194', '#D98F4E', 3.4);
  const cards = [[-24, '#D93A2B', HEART], [-2, '#17408B', SPADE], [20, '#D93A2B', DIAMOND]].map(([a, c, d]) => group(`translate(110 162) rotate(${a})`, rect(-6.4, -23, 12.8, 20.6, '#C9D4DC', 1.6), rect(-6, -23.4, 12, 19.8, '#FFFFFF', 1.6), group('translate(0 -13.6) scale(.52)', path(d, c)))).join('');
  const cup = oval(55, 160, 17, 4.4, '#D3DEE4') + oval(55, 158.8, 16, 3.8, '#F4F8FA') + path('M43.6 142H66.4C66.4 152 62 158.4 55 158.4S43.6 152 43.6 142Z', '#F4F8FA') + path('M60 142H66.4C66.4 152 62 158.4 55 158.4C60 156 61 148 60 142Z', '#D3DEE4') + line('M66 145C72 143.6 72 152 64 152.6', '#F4F8FA', 2.6) + oval(55, 142, 11.4, 3, '#D3DEE4') + oval(55, 142.3, 9.8, 2.2, '#6B3E26') +
    line('M51 135C48 130 54 127 51 121M58 135C55 130 61 127 58 121', '#FFFFFF', 1.8);
  const croissant = group('translate(82 156) scale(1.05)', path('M-12 4C-13-5-5-10 1-10S14-5 12 4C10 6 8 4 7 2C4-1-4-1-6 2C-8 5-10 6-12 4Z', '#E08E34'), line('M-6.4-7L-4.4 0M-.4-10L-.6-.8M6.4-8L4 0', '#A85C1C', 1.5), path('M-9-4C-6-8 0-9 4-8.4C0-7-5-6-8-2Z', '#F8C26A'));
  return sky(['#5AA7D6', '#86BFDD', '#BCD9DC', '#F5E3BC', '#FFD894'], 0, 160) + cloud(20, 26, 0.8, '#FFF6E6') +
    facade(-6, 66, 46, 90, wall('#F2C684', 4, 3)) + mansard(-6, 66, 46, 18, { ...roof, dormers: 3, chimneys: [[8, 10, 8]] }) + facade(40, 80, 36, 76, wall('#F8DCA6', 4, 2)) + mansard(40, 80, 36, 14, { ...roof, dormers: 2 }) +
    facade(76, 72, 40, 84, wall('#EDB877', 4, 2)) + mansard(76, 72, 40, 17, { ...roof, dormers: 2 }) + facade(116, 58, 50, 98, wall('#F8D79C', 4, 3)) + mansard(116, 58, 50, 18, { ...roof, dormers: 3, chimneys: [[28, 10, 8]] }) +
    [14, 36, 122, 146].map((x, i) => rect(x - 1.4, 130, 2.8, 26, '#7A4B34') + circle(x, 124, 14, i % 2 ? '#4E8F4E' : '#5FA052') + circle(x - 4, 119, 8, '#93BE5C')).join('') +
    rect(0, 152, 160, 84, '#E2B27A') + rect(0, 152, 160, 3, '#FFEBC4') + line(times(5, (r) => `M0 ${166 + r * 16}Q40 ${158 + r * 16} 80 ${166 + r * 16}T160 ${166 + r * 16}`), '#CC9860', 1.4) + oval(84, 227, 66, 8, '#B9804E') +
    rect(78, 20, 4, 142, '#8E5836') + rect(78, 20, 1.6, 142, '#C08050') + parasol + group('translate(-8 0)', chair('#1F8A57')) + group('translate(168 0) scale(-1 1)', chair('#1F8A57')) +
    // marble pedestal table
    path('M76 166H84L85 214H75Z', '#26304A') + path('M54 226C58 216 70 212 80 212S102 216 106 226H99C94 219 88 218 80 218S66 219 61 226Z', '#26304A') + oval(80, 168, 52, 12.5, '#A7793F') + oval(80, 165.4, 52, 12.5, '#C9D4DC') + oval(80, 164, 51, 11.8, '#F4F8FA') + line('M40 162C52 158 58 167 70 164M92 172C104 168 112 170 122 163', '#D3DEE4', 1.4) + rect(78, 150, 4, 14, '#8E5836') +
    cards + cup + group('translate(0 10)', croissant) + pigeon(22, 137.5, 0.95) + circle(103, 163, 1, '#E08E34') + circle(99, 166, 0.8, '#E08E34');
}

export const NOON = { 8: streetPlaque, 10: louvre, 11: institut, 12: chestnut, 13: fruitStall, 14: terrace };
