// What is behind the café: the sky, the moon or the sun, the Eiffel Tower and the far roofs.
import {
  rect, path, line, circle, group, times, seeded, halo, spark, eiffel, facade, layerSvg, poly,
} from './kit.js';

/** Flat screen-print sky, stretched over the whole window. */
export function skySvg(P) {
  const n = P.sky.length;
  const bands = P.sky.map((c, i) => {
    if (!i) return rect(0, 0, 100, 100, c);
    const y = 5 + (i * 62) / n;
    const b = i % 2 ? 1.6 : -1.6;
    return path(`M0 ${y}C30 ${y + b} 66 ${y - b} 100 ${y}V100H0Z`, c);
  }).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" preserveAspectRatio="none" class="mn-svg" aria-hidden="true" focusable="false">${bands}</svg>`;
}

/** Cumulus drawn once, about 120 wide, resting on y = 60. */
export function cloudSvg(P) {
  return layerSvg([0, 0, 130, 64],
    path('M14 60C-2 60 0 40 16 41C15 24 38 18 45 31C52 8 88 8 91 32C104 24 122 34 115 46C128 47 126 60 114 60Z', P.cloud) +
    path('M14 60C4 60 2 53 5 47C14 54 30 52 40 47C52 56 74 54 84 47C94 54 108 54 118 47C125 50 124 60 114 60Z', P.cloudShade));
}

function moon() {
  return halo(430, 40, [[66, '#1D2A5E'], [48, '#2A3870']]) + circle(430, 40, 31, '#FFEFC2') +
    path('M430 9A31 31 0 0 1 430 71A42 42 0 0 0 430 9Z', '#F2D596') + circle(418, 34, 5, '#F5DDA6') + circle(431, 52, 3.6, '#F5DDA6') + circle(426, 22, 2.8, '#F5DDA6');
}

function lights(P) {
  if (P.phase === 'night') {
    const random = seeded(515);
    return times(90, () => circle(-440 + random() * 1700, -280 + random() * 560, 0.8 + random() * 1.3, random() > 0.7 ? '#FFE9B4' : '#C9D6F5')) +
      spark(610, 24, 9, '#FFF6DC') + spark(846, -40, 8, '#FFF6DC') + spark(120, -30, 6, '#FFF6DC') +
      path('M775 126L-600-330V-130ZM775 126L1500 20V130Z', '#5C74B8', 'opacity=".4"') + halo(775, 124, [[9, '#FFE79A'], [5, '#FFFFFF']]) + moon();
  }
  if (P.phase === 'dusk') return halo(772, 470, [[250, '#F98F78'], [184, '#FFA873'], [122, '#FFC585'], [66, '#FFEBBA']]);
  if (P.phase === 'dawn') return halo(772, 440, [[230, '#FFCFA2'], [160, '#FFDDA8'], [100, '#FFECC0'], [52, '#FFFBE8']]);
  return halo(420, 40, [[88, '#8FC8EE'], [62, '#BFE0F2'], [36, '#FFF3C2']]) + circle(420, 40, 25, '#FFD75E');
}

const block = (x, y, w, h, wall, roof, P, seed) => {
  const random = seeded(seed);
  const bays = Math.max(2, Math.round(w / 24));
  const floors = Math.max(3, Math.round(h / 36));
  return facade(x, y, w, h, { wall, trim: P.far1, glass: P.farGlass, floors, bays, lit: () => P.evening && random() > 0.55, litColour: P.lit }) +
    poly([[x - 2, y], [x + 8, y - 26], [x + w - 8, y - 26], [x + w + 2, y]], roof) + times(bays - 1, (i) => rect(x + 14 + (i * (w - 24)) / (bays - 1), y - 18, 8, 13, P.evening && random() > 0.6 ? P.lit : P.farGlass)) +
    rect(x + w * 0.3, y - 44, 18, 20, wall) + times(2, (i) => rect(x + w * 0.3 + 3 + i * 8, y - 51, 5, 8, P.farGlass));
};

/** Far layer: 2100 × 1300 units, drawn from (-600, -320). */
export function farSvg(P) {
  const tower = eiffel(775, 640, 520, { iron: P.towerIron, shade: P.towerShade, light: P.towerLight, stretch: 1.12 });
  const hill = path('M-600 520Q-200 440 200 470T1500 450V1000H-600Z', P.far1);
  return layerSvg([-600, -320, 2100, 1300],
    lights(P) + hill + tower +
    [[-560, 400, 120], [-430, 372, 130], [-290, 410, 130], [-150, 384, 120], [-20, 420, 70]].map(([x, y, w], i) => block(x, y, w, 330, i % 2 ? P.far2 : P.far1, P.roofLight, P, 11 + i)).join('') +
    [[676, 494, 66], [812, 478, 74], [890, 452, 110], [1004, 480, 120], [1130, 440, 130], [1266, 470, 120], [1390, 440, 110]].map(([x, y, w], i) => block(x, y, w, 330, i % 2 ? P.far1 : P.far2, P.roofLight, P, 31 + i)).join(''));
}

/** Glitter of the tower, shown for a moment now and then at night. */
export function glitterSvg() {
  const random = seeded(77);
  const half = (h) => (h < 110 ? 62 - h * 0.42 : 16 * Math.exp(-(h - 110) / 95) + 2);
  return layerSvg([675, 100, 200, 560], times(46, (i) => {
    const h = 90 + random() * 230;
    return spark(775 + (random() * 2 - 1) * half(h) * 1.7, 640 - (h * 520) / 330, i % 7 ? 3 + random() * 4 : 10, '#FFFDF0');
  }));
}

/** A few birds far away, for the scheduler to send across the sky. */
export const flockSvg = (P) => layerSvg([0, 0, 110, 50], group('translate(0 6)',
  line([[14, 24, 9], [36, 12, 10], [58, 26, 8], [82, 14, 9], [97, 30, 7]].map(([x, y, s]) => `M${x - s} ${y - s * 0.3}Q${x - s * 0.4} ${y - s * 0.8} ${x} ${y}Q${x + s * 0.4} ${y - s * 0.8} ${x + s} ${y - s * 0.3}`).join(''), P.iron, 2)));
