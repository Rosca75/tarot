// Drawing vocabulary of the street corner, on top of the kit shared with the trumps.
import { rect, path, line, circle, oval, poly, group, times, seeded } from '../../../cards/trumps-kit.js';

export * from '../../../cards/trumps-kit.js';

/** <svg> of one layer. box = [x, y, width, height] in scene units. */
export const layerSvg = (box, body, cls = '') =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box.join(' ')}" class="mn-svg ${cls}" aria-hidden="true" focusable="false">${body}</svg>`;

/** Red geraniums and leaves spilling over a window box, w wide, resting on y. */
export function flowers(x, y, w, P, seed = 7, size = 1) {
  const random = seeded(seed);
  const n = Math.round(w / (7.5 * size));
  const spots = Array.from({ length: n }, (_, i) => [x + ((i + 0.5) * w) / n, y - random() * 9 * size]);
  return spots.map(([fx, fy], i) => circle(fx, fy, 6.4 * size, i % 3 ? P.leaf : P.leafLight)).join('') +
    spots.filter((_, i) => i % 2 === 0).map(([fx, fy]) =>
      circle(fx + 1.5, fy - 5 * size, 3.7 * size, P.bloom) + circle(fx + 0.6, fy - 6.2 * size, 1.4 * size, '#FFB3A0')).join('');
}

/** Tall French window, glass w × h with its top left corner at (x, y). */
export function frenchWindow(x, y, w, h, P, o = {}) {
  const { shutters = true, lit = false, box = 0, seed = 7, rail = true, curtains = true } = o;
  const f = w * 0.09;
  const glass = lit ? P.lit : P.glass;
  const sw = w * 0.46;
  const slats = Math.floor(h / 7.5);
  const shutter = (sx) => rect(sx, y - f * 0.4, sw, h + f * 0.4, P.shutterDark, 1.5) +
    times(slats, (i) => rect(sx + sw * 0.14, y + 3 + (i * (h - 4)) / slats, sw * 0.72, ((h - 4) / slats) * 0.6, P.shutter)) +
    rect(sx + sw * 0.05, y + h * 0.48, sw * 0.9, h * 0.035, P.shutterDark);
  const drape = path(`M${x} ${y}H${x + w * 0.4}C${x + w * 0.36} ${y + h * 0.34} ${x + w * 0.2} ${y + h * 0.5} ${x} ${y + h * 0.58}Z`, P.curtain, `opacity="${lit ? 0.85 : 0.55}"`);
  return (shutters ? shutter(x - f - sw - 1) + shutter(x + w + f + 1) : '') +
    rect(x - f, y - f, w + 2 * f, h + f, P.houseTrim) + rect(x - f, y - f, w + 2 * f, f * 0.45, P.houseTrim) +
    rect(x, y, w, h, glass) + path(`M${x + w * 0.62} ${y}H${x + w}V${y + h * 0.5}L${x + w * 0.2} ${y + h}H${x}V${y + h * 0.86}Z`, lit ? P.litDeep : P.glassLight, 'opacity=".5"') +
    (curtains ? drape + `<g transform="matrix(-1 0 0 1 ${2 * x + w} 0)">${drape}</g>` : '') +
    rect(x, y, w, h * 0.05, P.roofDark) + rect(x + w / 2 - f * 0.32, y, f * 0.64, h, P.houseTrim) +
    line(`M${x} ${y + h * 0.33}H${x + w}`, P.houseTrim, f * 0.5) +
    (rail ? railing(x - f * 1.6, y + h * 0.62, w + f * 3.2, h * 0.4, P, Math.round(w / 6)) : '') +
    (box ? rect(x - f * 1.5, y + h * 0.9, w + f * 3, h * 0.13, P.woodDark, 2) + flowers(x - f, y + h * 0.9, w + 2 * f, P, seed, box) : '');
}

/** Wrought-iron balcony front: hoops between two bars. */
export function railing(x, y, w, h, P, n) {
  const step = w / n;
  return rect(x, y, w, h * 0.09, P.iron) + rect(x, y + h * 0.9, w, h * 0.1, P.iron) +
    line(times(n + 1, (i) => `M${(x + i * step).toFixed(1)} ${y}V${y + h}`), P.iron, Math.max(1, h * 0.035)) +
    line(times(n, (i) => {
      const cx = x + (i + 0.5) * step;
      const r = Math.min(step * 0.42, h * 0.2);
      return `M${(cx - r).toFixed(1)} ${y + h * 0.36}a${r.toFixed(1)} ${r.toFixed(1)} 0 1 0 ${(2 * r).toFixed(1)} 0a${r.toFixed(1)} ${r.toFixed(1)} 0 1 0 ${(-2 * r).toFixed(1)} 0`;
    }), P.iron, Math.max(0.9, h * 0.03));
}

/** Zinc roof with round-headed dormers, sitting on y. lit = indexes of the lit dormers. */
export function zincRoof(x, y, w, h, P, { dormers = 3, lit = [], inset = 26 } = {}) {
  const pitch = w / dormers;
  const dormer = (i) => {
    const cx = x + (i + 0.5) * pitch;
    const [dw, dh] = [h * 0.44, h * 0.74];
    const top = y - dh;
    return path(`M${cx - dw * 0.72} ${y}V${top + dw * 0.4}Q${cx} ${top - dw * 0.46} ${cx + dw * 0.72} ${top + dw * 0.4}V${y}Z`, P.houseTrim) +
      path(`M${cx - dw * 0.92} ${top + dw * 0.5}Q${cx} ${top - dw * 0.7} ${cx + dw * 0.92} ${top + dw * 0.5}L${cx + dw * 0.8} ${top + dw * 0.62}Q${cx} ${top - dw * 0.3} ${cx - dw * 0.8} ${top + dw * 0.62}Z`, P.roofDark) +
      path(`M${cx - dw * 0.46} ${y - 4}V${top + dw * 0.62}Q${cx} ${top + dw * 0.04} ${cx + dw * 0.46} ${top + dw * 0.62}V${y - 4}Z`, lit.includes(i) ? P.lit : P.glass) +
      rect(cx - 1.4, top + dw * 0.3, 2.8, y - 4 - top - dw * 0.3, P.houseTrim) + rect(cx - dw * 0.46, y - dh * 0.42, dw * 0.92, 2.2, P.houseTrim);
  };
  return poly([[x, y], [x + inset, y - h], [x + w - inset, y - h], [x + w, y]], P.roof) +
    poly([[x, y], [x + inset, y - h], [x + w * 0.42, y - h], [x + w * 0.3, y]], P.roofLight) +
    line(times(Math.floor(w / 26), (i) => `M${x + 14 + i * 26} ${y}L${x + inset + 5 + (i * (w - 2 * inset)) / Math.floor(w / 26)} ${y - h}`), P.roofDark, 1.2, 'opacity=".45"') +
    times(dormers, dormer) + rect(x + inset - 5, y - h - 5, w - 2 * inset + 10, 7, P.roofDark, 2) + rect(x + inset - 5, y - h - 5, w - 2 * inset + 10, 2.4, P.roofLight, 1);
}

/** Brick chimney stack with n clay pots; y is its foot. */
export const chimney = (x, y, n, h, P) => {
  const w = n * 13 + 6;
  return rect(x, y - h, w, h, P.brick) + rect(x + w * 0.62, y - h, w * 0.38, h, P.brickDark) + rect(x - 3, y - h, w + 6, 6, P.houseTrim) +
    times(n, (i) => path(`M${x + 4.5 + i * 13} ${y - h}L${x + 6 + i * 13} ${y - h - 17}H${x + 13 + i * 13}L${x + 14.5 + i * 13} ${y - h}Z`, P.pot) + rect(x + 4.6 + i * 13, y - h - 20, 9.8, 4, P.brickDark, 1));
};

/** Dressed stone in staggered courses, each block with a lit upper edge. */
export function masonry(x0, y0, w, h, P, { course = 40, block = 96, seed = 3 } = {}) {
  const random = seeded(seed);
  const rows = Math.ceil(h / course);
  let out = rect(x0, y0, w, h, P.stone);
  for (let r = 0; r < rows; r++) {
    const y = y0 + r * course;
    const shift = r % 2 ? block / 2 : 0;
    for (let x = x0 - shift; x < x0 + w; x += block) {
      const from = Math.max(x, x0);
      const to = Math.min(x + block, x0 + w);
      if (random() > 0.62) out += rect(from, y, to - from, course, P.stoneAlt);
      if (x > x0) out += rect(x - 1, y, 2, course, P.joint);
    }
    out += rect(x0, y - 1.2, w, 2.4, P.joint) + rect(x0, y + 1.2, w, 1.6, P.stoneLight);
  }
  return out;
}

/** Cast-iron Paris street lamp, h high, its foot at (x, y). The glow is a separate layer. */
export function streetLamp(x, y, h, P) {
  const s = h / 560;
  const [dark, light] = [P.iron, P.ironLight];
  const lantern = path('M-23-470H23L34-532H-34Z', P.lampGlass) + path('M0-470H23L34-532H8Z', '#FFFFFF', 'opacity=".28"') +
    line('M-23-470L-34-532M23-470L34-532M-7.6-470L-11-532M7.6-470L11-532', dark, 3) +
    path('M-40-532H40L22-556C14-560 10-566 8-572H-8C-10-566-14-560-22-556Z', dark) + path('M-40-532H-10L-6-560C-14-560-22-556-22-556Z', light) + rect(-3, -588, 6, 18, dark) + circle(0, -590, 6, dark) +
    path('M-26-470H26L14-452H-14Z', dark) + circle(0, -484, 5, P.lamps ? '#FFFFFF' : P.houseTrim);
  return group(`translate(${x} ${y}) scale(${s})`,
    oval(4, 0, 44, 8, 'rgba(16,26,48,.22)'),
    path('M-30 0C-30-10-24-12-22-22L-17-92H17L22-22C24-12 30-10 30 0Z', dark), path('M-30 0C-30-10-24-12-22-22L-17-92H-5L-8-22C-9-12-12-10-12 0Z', light),
    rect(-21, -102, 42, 12, dark, 3), rect(-24, -30, 48, 7, dark, 3), path('M-11-102L-7-448H7L11-102Z', dark), path('M-11-102L-7-448H-2.6L-4-102Z', light),
    rect(-14, -190, 28, 9, dark, 4), rect(-11, -330, 22, 7, dark, 3), rect(-13, -452, 26, 9, dark, 3),
    line('M0-392H-40M0-392H40', dark, 5), circle(-42, -392, 6, dark), circle(42, -392, 6, dark),
    line('M-4-372C-24-372-30-384-28-390M4-372C24-372 30-384 28-390', dark, 3.4), lantern);
}
