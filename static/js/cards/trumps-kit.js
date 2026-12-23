// trumps-kit.js — the drawing vocabulary shared by the 21 Paris scenes and the Excuse.
//
// Every helper returns an SVG fragment string. Nothing here creates an id, a gradient or a
// clip-path: flat fills only, so a card can be rendered any number of times on a page.

const f2 = (v) => +(+v).toFixed(2);

export const WIDTH = 160;
export const HEIGHT = 236;

/* ---------- primitives ---------- */

export const rect = (x, y, w, h, fill, rx = 0) =>
  `<rect x="${f2(x)}" y="${f2(y)}" width="${f2(w)}" height="${f2(h)}"${rx ? ` rx="${rx}"` : ''} fill="${fill}"/>`;
export const path = (d, fill, extra = '') => `<path d="${d}" fill="${fill}"${extra && ' ' + extra}/>`;
export const line = (d, stroke, w = 1, extra = '') =>
  `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${extra && ' ' + extra}/>`;
export const circle = (x, y, r, fill) => `<circle cx="${f2(x)}" cy="${f2(y)}" r="${f2(r)}" fill="${fill}"/>`;
export const oval = (x, y, rx, ry, fill) =>
  `<ellipse cx="${f2(x)}" cy="${f2(y)}" rx="${f2(rx)}" ry="${f2(ry)}" fill="${fill}"/>`;
export const poly = (pts, fill) => `<path d="M${pts.map((p) => `${f2(p[0])} ${f2(p[1])}`).join('L')}Z" fill="${fill}"/>`;
export const group = (transform, ...kids) => `<g transform="${transform}">${kids.join('')}</g>`;
export const fade = (opacity, ...kids) => `<g opacity="${opacity}">${kids.join('')}</g>`;
/** Calls fn(0..count-1) and joins the results. */
export const times = (count, fn) => Array.from({ length: count }, (_, i) => fn(i)).join('');
/** Draws the content and its mirror image around the vertical line x = axis. */
export const mirror = (axis, ...kids) =>
  kids.join('') + `<g transform="matrix(-1 0 0 1 ${2 * axis} 0)">${kids.join('')}</g>`;

/** Small deterministic random generator, so a scene is identical at each render. */
export function seeded(seed) {
  let s = seed;
  return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
}

/* ---------- skies and light ---------- */

/** Flat screen-print sky: colours from top to bottom between y0 and y1, with softly curved edges. */
export function sky(colours, y0 = 0, y1 = HEIGHT, bend = 5) {
  const step = (y1 - y0) / colours.length;
  return rect(0, 0, WIDTH, HEIGHT, colours[0]) + colours.slice(1).map((c, i) => {
    const y = f2(y0 + step * (i + 1));
    const b = i % 2 ? bend : -bend;
    return path(`M0 ${y}C50 ${y + b} 110 ${y - b} 160 ${y}V236H0Z`, c);
  }).join('');
}

/** Concentric halos, largest first: rings = [[radius, colour], …]. */
export const halo = (x, y, rings) => rings.map(([r, c]) => circle(x, y, r, c)).join('');

/** Sun beams as thin triangles. */
export const beams = (x, y, r0, r1, count, half, fill, start = 0) =>
  path(times(count, (i) => {
    const a = start + (i * 2 * Math.PI) / count;
    const at = (r, d) => `${f2(x + r * Math.cos(a + d))} ${f2(y + r * Math.sin(a + d))}`;
    return `M${at(r0, 0)}L${at(r1, -half)}L${at(r1, half)}Z`;
  }), fill);

/** Pointed rays, wide at the sun and vanishing outwards; every other ray is shorter. */
export const rays = (x, y, r0, r1, count, half, fill, start = 0) =>
  path(times(count, (i) => {
    const a = start + (i * 2 * Math.PI) / count;
    const at = (r, d) => `${f2(x + r * Math.cos(a + d))} ${f2(y + r * Math.sin(a + d))}`;
    return `M${at(r0, -half)}L${at(i % 2 ? r1 * 0.66 : r1, 0)}L${at(r0, half)}Z`;
  }), fill);

/** Flat-bottomed poster cloud, about 40 wide at scale 1, resting on y. */
export const cloud = (x, y, s, fill) =>
  group(`translate(${x} ${y}) scale(${s})`,
    path('M-20 0C-24 0-24-6-19-6C-19-12-10-14-7-9C-4-17 8-17 9-8C14-12 20-8 18-4C23-4 23 0 19 0Z', fill));

/** Four-pointed sparkle. */
export const spark = (x, y, r, fill) => {
  const q = r * 0.16;
  return path(`M${f2(x)} ${f2(y - r)}L${f2(x + q)} ${f2(y - q)}L${f2(x + r)} ${f2(y)}L${f2(x + q)} ${f2(y + q)}` +
    `L${f2(x)} ${f2(y + r)}L${f2(x - q)} ${f2(y + q)}L${f2(x - r)} ${f2(y)}L${f2(x - q)} ${f2(y - q)}Z`, fill);
};

/** Tapered fold of cloth from (x0, y0) to (x1, y1), w wide in the middle and bowed sideways by b. */
export const crease = (x0, y0, x1, y1, w, b, fill) => {
  const [mx, my] = [(x0 + x1) / 2 + b, (y0 + y1) / 2];
  return path(`M${x0} ${y0}Q${f2(mx - w)} ${f2(my)} ${x1} ${y1}Q${f2(mx + w)} ${f2(my)} ${x0} ${y0}Z`, fill);
};

/** Distant flying birds: list of [x, y, size]. */
export const birds = (list, stroke, w = 1.1) =>
  line(list.map(([x, y, s]) => `M${x - s} ${y - s * 0.35}Q${x - s * 0.4} ${y - s * 0.7} ${x} ${y}Q${x + s * 0.4} ${y - s * 0.7} ${x + s} ${y - s * 0.35}`).join(''), stroke, w);

/* ---------- architecture ---------- */

/** Pointed (gothic) opening. */
export const lancet = (x, y, w, h, fill) =>
  path(`M${f2(x)} ${f2(y + h)}V${f2(y + w * 0.9)}Q${f2(x + w * 0.05)} ${f2(y + w * 0.3)} ${f2(x + w / 2)} ${f2(y)}Q${f2(x + w * 0.95)} ${f2(y + w * 0.3)} ${f2(x + w)} ${f2(y + w * 0.9)}V${f2(y + h)}Z`, fill);

/** Round-headed opening. */
export const arch = (x, y, w, h, fill) =>
  path(`M${f2(x)} ${f2(y + h)}V${f2(y + w / 2)}A${f2(w / 2)} ${f2(w / 2)} 0 0 1 ${f2(x + w)} ${f2(y + w / 2)}V${f2(y + h)}Z`, fill);

/** Maps the unit square on a quadrilateral [topLeft, topRight, bottomRight, bottomLeft] with true perspective. */
export function warp([a, b, c, d]) {
  const sx = a[0] - b[0] + c[0] - d[0];
  const sy = a[1] - b[1] + c[1] - d[1];
  const x1 = b[0] - c[0];
  const x2 = d[0] - c[0];
  const y1 = b[1] - c[1];
  const y2 = d[1] - c[1];
  const den = x1 * y2 - x2 * y1;
  const gx = (sx * y2 - x2 * sy) / den;
  const hy = (x1 * sy - sx * y1) / den;
  return (u, v) => {
    const w = gx * u + hy * v + 1;
    return [((b[0] - a[0] + gx * b[0]) * u + (d[0] - a[0] + hy * d[0]) * v + a[0]) / w,
      ((b[1] - a[1] + gx * b[1]) * u + (d[1] - a[1] + hy * d[1]) * v + a[1]) / w];
  };
}
/** Rectangle of the unit square drawn through a warp() mapping. */
export const tile = (map, u0, v0, u1, v1, fill) => poly([map(u0, v0), map(u1, v0), map(u1, v1), map(u0, v1)], fill);

/** Many warped rectangles [u0, v0, u1, v1] of one colour as a single path (railings). */
export const tiles = (map, list, fill) => path(list.map(([u0, v0, u1, v1]) =>
  `M${[map(u0, v0), map(u1, v0), map(u1, v1), map(u0, v1)].map((p) => p.map(f2).join(' ')).join('L')}Z`).join(''), fill);

/**
 * Flat Haussmann front. o = { floors, bays, wall, trim, glass, rail, lit, litColour, shutters }.
 * lit(floor, bay) → true draws the window with litColour.
 */
export function facade(x, y, w, h, o) {
  const fh = h / o.floors;
  const bw = w / o.bays;
  const ww = bw * (o.shutters ? 0.4 : 0.46);
  let out = rect(x, y, w, h, o.wall);
  for (let f = 0; f < o.floors; f++) {
    const top = y + f * fh;
    out += rect(x, top + fh * 0.94, w, fh * 0.06, o.trim);
    for (let b = 0; b < o.bays; b++) {
      const wx = x + b * bw + (bw - ww) / 2;
      const glass = o.lit && o.lit(f, b) ? o.litColour : o.glass;
      if (o.shutters) out += rect(wx - ww * 0.55, top + fh * 0.2, ww * 2.1, fh * 0.6, o.shutters);
      out += rect(wx - ww * 0.12, top + fh * 0.14, ww * 1.24, fh * 0.06, o.trim);
      out += rect(wx, top + fh * 0.2, ww, fh * 0.66, glass);
      if (o.rail) out += rect(wx - ww * 0.18, top + fh * 0.66, ww * 1.36, fh * 0.2, o.rail);
    }
    if (o.rail && o.balcony && o.balcony.includes(f)) out += rect(x - 1.5, top + fh * 0.66, w + 3, fh * 0.22, o.rail);
  }
  return out;
}

/** Zinc mansard roof with dormers and chimney pots, sitting on y. */
export function mansard(x, y, w, h, o) {
  const inset = o.inset ?? h * 0.25;
  const bw = w / o.dormers;
  let out = '';
  if (o.chimneys) {
    out = o.chimneys.map(([cx, cw, ch]) =>
      rect(x + cx, y - h - ch, cw, ch + 4, o.brick) +
      times(Math.floor(cw / 3.4), (i) => rect(x + cx + 0.8 + i * 3.4, y - h - ch - 4, 2, 4.5, o.pot))).join('');
  }
  out += poly([[x, y], [x + inset, y - h], [x + w - inset, y - h], [x + w, y]], o.roof);
  out += rect(x + inset - 1, y - h - 1, w - 2 * inset + 2, 1.8, o.edge);
  out += times(o.dormers, (i) => {
    const dx = x + (i + 0.5) * bw;
    const dw = Math.min(bw * 0.42, h * 0.5);
    const lit = o.lit && o.lit(i) ? o.litColour : o.glass;
    return rect(dx - dw / 2 - 1, y - h * 0.72, dw + 2, h * 0.72, o.edge) + rect(dx - dw / 2, y - h * 0.62, dw, h * 0.54, lit);
  });
  return out + rect(x - 1.5, y - 1, w + 3, 2.4, o.edge);
}

/** Paris street lamp standing on (x, y). h = total height. */
export const lamp = (x, y, h, iron, glass) => {
  const s = h / 60;
  return group(`translate(${x} ${y}) scale(${f2(s)})`,
    path('M-4 0L-3-5H3L4 0ZM-1.8-5L-1.1-40H1.1L1.8-5ZM-2.4-14H2.4V-12H-2.4ZM-3-41H3V-39.4H-3Z', iron),
    path('M-3-41L-5-52H5L3-41Z', glass),
    path('M-6-52L0-58L6-52ZM-.8-61H.8V-57H-.8Z', iron),
    line('M-3-41L-5-52M3-41L5-52', iron, 0.9));
};

/* ---------- the little inhabitants ---------- */

/** Pigeon standing on (x, y), facing right; about 28 wide at scale 1. */
export const pigeon = (x, y, s, o = {}) => {
  const { flip, body = '#8794A8', wing = '#6B778D', neck = '#4E8C7C', leg = '#E0705A', eye = '#1B2A4A', beak = '#F2C14B' } = o;
  return group(`translate(${x} ${y}) scale(${flip ? -s : s} ${s})`,
    line('M0-4L-1 0H2.4M4-4L4 0H7.4', leg, 1.1),
    path('M-15-5L-5-9C0-12 4-14 5-18C6.5-21.5 12.5-21 12.3-16C12-9 9-3 3-3C-3-2.4-8-4-15-5Z', body),
    path('M4.6-16.6C7-14.8 10-14.6 12.3-15.4C12-12.6 11.6-11 11-9.4C8-9.6 5-11 3.2-13.2Z', neck),
    path('M-13-5.6C-7-11 1-12 5.6-8.4C2-4.4-5-4-13-5.6Z', wing),
    path('M12.2-17.6L16-15.8L12-15Z', beak), circle(9.4, -17.4, 0.95, eye));
};

/** Sitting cat seen from behind or as a silhouette, on (x, y); about 26 high at scale 1. */
export const cat = (x, y, s, fill, o = {}) =>
  group(`translate(${x} ${y}) scale(${o.flip ? -s : s} ${s})`,
    line('M5-2C14-1 15-9 12-13C10.6-15 13-18 15-16', fill, 2.6),
    path('M-7 0C-9-8-5-13-4-17H4C5-13 9-8 7 0Z', fill),
    path('M-5.6-17C-7-21-6.6-25-6-28L-2.6-25.2C-1-25.8 1-25.8 2.6-25.2L6-28C6.6-25 7-21 5.6-17C3-13.6-3-13.6-5.6-17Z', fill),
    o.eyes ? circle(-2.4, -20.4, 1, o.eyes) + circle(2.4, -20.4, 1, o.eyes) : '',
    o.collar ? path('M-4.4-15.4C-2-13.8 2-13.8 4.4-15.4L4.2-13.4C2-12 -2-12-4.2-13.4Z', o.collar) : '');

/** Pixel the mouse, hidden in a few cards; facing right, standing on (x, y); about 20 high. */
export const pixel = (x, y, s, o = {}) => {
  const { flip, fur = '#AEB9CC', shade = '#8D9AB3', pink = '#F59DAE', scarf = '#D93A2B', dark = '#1B2A4A' } = o;
  return group(`translate(${x} ${y}) scale(${flip ? -s : s} ${s})`,
    line('M-6-3C-13-2-13-10-9-11', pink, 1.3),
    path('M-7 0C-9-8-3-12 1-12C6-12 7-5 6 0Z', fur),
    path('M-6-8.4C-3-6 2-6 5.4-8L4.6-5.4L-1-3.4Z', scarf),
    circle(-3.4, -18, 4.4, shade), circle(-3.4, -18, 2.7, pink),
    path('M-4.6-13C-4-19 4-20 8-15C9.6-13 10.6-12 11.4-11C10-8.6 3-7.4-1-8.6C-3.6-9.4-4.8-11-4.6-13Z', fur),
    circle(3.4, -18.6, 4.4, fur), circle(3.8, -18.4, 2.8, pink),
    circle(5.6, -13.4, 1.1, dark), circle(11.2, -11.2, 1.1, dark),
    line('M4-6L9-5.4', shade, 1.8), oval(0.4, -0.5, 3.6, 1.3, pink));
};

/* ---------- the Eiffel Tower (trumps 7 and 21) ---------- */

// Half-widths in metres of the real tower at each height, as quadratic curves [h0, h1, w0, wc, w1].
const quad = (t, a, b, c) => (1 - t) * (1 - t) * a + 2 * t * (1 - t) * b + t * t * c;

/**
 * Eiffel Tower with its base centred on (cx, base), H units high (330 m in reality).
 * o = { iron, shade, light, stretch }: stretch widens it slightly, as when seen from below.
 */
export function eiffel(cx, base, H, o) {
  const u = H / 330;
  const k = o.stretch ?? 1;
  const X = (m) => f2(m * u * k);
  const Y = (m) => f2(-m * u);
  const P = (x, y) => `${X(x)} ${Y(y)}`;
  const leg = (h0, h1, out, inn) => {
    const mid = (h0 + h1) / 2;
    return `M${P(-out[0], h0)}Q${P(-out[1], mid)} ${P(-out[2], h1)}L${P(-inn[2], h1)}Q${P(-inn[1], mid)} ${P(-inn[0], h0)}Z`;
  };
  const lattice = (h0, h1, out, inn, rows) => times(rows, (i) => {
    const [t0, t1] = [i / rows, (i + 1) / rows];
    const at = (t, w) => P(-quad(t, ...w), h0 + (h1 - h0) * t);
    return `M${at(t0, out)}L${at(t1, inn)}M${at(t0, inn)}L${at(t1, out)}M${at(t1, out)}L${at(t1, inn)}`;
  });
  const low = [[62.5, 46, 36], [38, 28, 19]];
  const mid = [[33, 24, 18.5], [18, 12, 7]];
  const thin = f2(Math.max(0.35, 1.7 * u));
  const left = path(leg(3, 57, ...low) + leg(62, 113, ...mid), o.iron) +
    line(lattice(3, 57, ...low, 4) + lattice(62, 113, ...mid, 4), o.light, thin) +
    path(`M${P(-64, 0)}V${Y(5)}H${X(-36)}V0Z`, o.shade);
  const right = path(leg(3, 57, ...low) + leg(62, 113, ...mid), o.shade) +
    line(lattice(3, 57, ...low, 4) + lattice(62, 113, ...mid, 4), o.iron, thin) +
    path(`M${P(-64, 0)}V${Y(5)}H${X(-36)}V0Z`, o.shade);
  const spire = `M${P(-16, 117)}C${P(-9.5, 160)} ${P(-6, 215)} ${P(-4.4, 275)}H${X(4.4)}C${P(6, 215)} ${P(9.5, 160)} ${P(16, 117)}Z` +
    `M${P(-5.6, 118)}C${P(-3.6, 138)} ${P(-1.4, 160)} ${P(0, 178)}C${P(1.4, 160)} ${P(3.6, 138)} ${P(5.6, 118)}Z`;
  const halfW = (h) => { const t = (h - 117) / 158; return (1 - t) ** 3 * 16 + 3 * t * (1 - t) ** 2 * 9.5 + 3 * t * t * (1 - t) * 6 + t ** 3 * 4.4; };
  const upper = times(9, (i) => {
    const [a, b] = [180 + i * 10.4, 190.4 + i * 10.4];
    return `M${P(-halfW(a), a)}L${P(halfW(b), b)}M${P(halfW(a), a)}L${P(-halfW(b), b)}`;
  }) + times(4, (i) => {
    const [a, b] = [119 + i * 14, 133 + i * 14];
    const inner = (h) => 5.6 * (1 - (h - 118) / 60);
    return [-1, 1].map((s) => `M${P(s * halfW(a), a)}L${P(s * inner(b), b)}M${P(s * inner(a), a)}L${P(s * halfW(b), b)}`).join('');
  });
  return group(`translate(${cx} ${base})`,
    // the great arch and the ironwork filling the space above it
    path(`M${P(-34, 14)}C${P(-29, 38)} ${P(-14, 47)} ${P(0, 47)}C${P(14, 47)} ${P(29, 38)} ${P(34, 14)}L${P(20, 57)}H${X(-20)}Z`, o.shade),
    line(`M${P(-35.5, 9)}C${P(-29, 33)} ${P(-14, 42)} ${P(0, 42)}C${P(14, 42)} ${P(29, 33)} ${P(35.5, 9)}`, o.light, f2(2.6 * u)),
    left, `<g transform="scale(-1 1)">${right}</g>`,
    path(spire, o.iron, 'fill-rule="evenodd"'), line(upper, o.light, thin * 0.8),
    // the three platforms, the campanile and the antenna
    path(`M${P(-39, 55)}V${Y(61)}H${X(39)}V${Y(55)}Z`, o.iron), path(`M${P(-37, 61)}V${Y(65)}H${X(37)}V${Y(61)}Z`, o.shade),
    path(`M${P(-39, 59.4)}V${Y(61.6)}H${X(39)}V${Y(59.4)}Z`, o.light),
    path(`M${P(-21.5, 111)}V${Y(117)}H${X(21.5)}V${Y(111)}Z`, o.iron), path(`M${P(-19, 117)}V${Y(120.5)}H${X(19)}V${Y(117)}Z`, o.shade),
    path(`M${P(-21.5, 115.2)}V${Y(117.4)}H${X(21.5)}V${Y(115.2)}Z`, o.light),
    path(`M${P(-7.6, 273)}V${Y(281)}H${X(7.6)}V${Y(273)}ZM${P(-5, 281)}V${Y(289)}Q${P(-4, 297)} ${P(0, 298)}Q${P(4, 297)} ${P(5, 289)}V${Y(281)}Z`, o.iron),
    path(`M${P(-1.5, 296)}L${P(-0.7, 330)}H${X(0.7)}L${P(1.5, 296)}Z`, o.shade));
}
