// Shared drawing kit of the court cards: inks, tiny SVG helpers, faces, hands, crowns.
// The light always comes from the left: every form has a flat colour and one darker
// flat shape on its right side. A face's shadow edge also draws the profile of its nose.

export const INKS = {
  paper: '#F4F8FA', grey: '#C3D0D8', zinc: '#A7B6BF', steel: '#6F828E',
  night: '#1B2A4A', deep: '#101B33', enamel: '#17408B', sky: '#6FA3DC',
  red: '#D93A2B', brick: '#A82419', wine: '#6B1720', pink: '#F29C8E',
  lamp: '#FFC53D', gold: '#E59E1C', bronze: '#B06F12',
  green: '#1F6B4A', pine: '#124430', leaf: '#5BAA6B', lime: '#A8CF6B',
  orange: '#EE7B30', rust: '#B94E17', crust: '#E0A04E', bake: '#B46F28', wood: '#8A5327',
};

export const SKIN = {
  rose: { base: '#FAD3BF', dark: '#EBA98F', line: '#8A3F30', cheek: '#F08F7B' },
  peach: { base: '#F3BE98', dark: '#DB9367', line: '#7C3B22', cheek: '#E87C5C' },
  honey: { base: '#DDA06C', dark: '#BC7844', line: '#5E2F16', cheek: '#CF6E44' },
  clay: { base: '#A9683F', dark: '#84492A', line: '#3D1D10', cheek: '#B9533A' },
  cocoa: { base: '#744529', dark: '#55301B', line: '#26120A', cheek: '#8E3F2C' },
};

// ---- helpers -------------------------------------------------------------------------

export const p = (d, fill, more = '') => `<path d="${d}" fill="${fill}"${more && ` ${more}`}/>`;
export const l = (d, stroke, w = 2, more = '') =>
  `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${more && ` ${more}`}/>`;
export const c = (x, y, r, fill) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`;
export const o = (x, y, r, stroke, w = 2) => `<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="${stroke}" stroke-width="${w}"/>`;
export const e = (x, y, rx, ry, fill, turn = 0) =>
  `<ellipse rx="${rx}" ry="${ry}" fill="${fill}" transform="translate(${x} ${y})${turn ? ` rotate(${turn})` : ''}"/>`;
export const g = (transform, ...parts) => `<g transform="${transform}">${parts.join('')}</g>`;
/** Draws `parts` only inside the outline `d`. The id must be unique within one card. */
export const inside = (id, d, ...parts) =>
  `<clipPath id="${id}"><path d="${d}"/></clipPath><g clip-path="url(#${id})">${parts.join('')}</g>`;

// ---- faces ---------------------------------------------------------------------------

const EYES = {
  open: (x, k) => e(x, -2, 3.1, 3.9, k.ink) + c(x - 1, -3.5, 1.15, '#fff'),
  side: (x, k) => e(x, -2, 5, 4.2, '#fff') + e(x - 1.7, -1.9, 2.8, 3.6, k.ink) + l(`M${x - 5}-3Q${x}-8 ${x + 5}-3`, k.ink, 1.8),
  shut: (x, k) => l(`M${x - 4.5}-2Q${x} 3 ${x + 4.5}-2`, k.ink, 2.4),
  glad: (x, k) => l(`M${x - 4.5} 0Q${x}-6 ${x + 4.5} 0`, k.ink, 2.6),
  lash: (x, k) => {
    const s = Math.sign(x);
    return e(x, -2, 3.2, 4, k.ink) + c(x - 1, -3.6, 1.2, '#fff')
      + l(`M${x - 5 * s}-4Q${x}-9 ${x + 5 * s}-4.5L${x + 8 * s}-7.5`, k.ink, 2);
  },
};

const MOUTHS = {
  smile: (k) => l('M-8 17Q0 23.5 8 16', k.tone.line, 2.3),
  none: () => '',
  calm: (k) => l('M-6 19H6', k.tone.line, 2.3),
  grin: () => p('M-10 15.5Q0 19 10 15Q8 26 0 26Q-8 26-10 15.5Z', '#7A1A24') + p('M-9 16Q0 19 9 15.6L8 19Q0 21.5-8 19.3Z', '#fff'),
  sing: () => e(0, 20, 6.5, 7.5, '#6B1720') + p('M-5 23.5Q0 20 5 23.5Q3 27.5 0 27.5Q-3 27.5-5 23.5Z', '#F08F7B') + p('M-4.5 14.8Q0 13 4.5 14.8L4 17H-4Z', '#fff'),
  lips: (k) => p('M-8 17.5Q-4 13.5 0 15.5Q4 13.5 8 17Q5 23.5 0 23.5Q-5 23.5-8 17.5Z', k.lip) + l('M-7.5 17.5Q0 19.5 7.5 17', k.lipLine, 1.3),
};

/**
 * A face about 52 wide and 66 high, centred between the eyes and the nose.
 * w: half width, jw: half width of the jaw, chin / top: heights, dx: turn of the features,
 * brow: [colour, thickness, slope], nose: size.
 */
export function face(options) {
  const f = {
    tone: SKIN.peach, w: 26, jw: 17, chin: 32, top: -34, dx: 0, eyes: 'open', mouth: 'smile', brow: ['#1B2A4A', 3.4, 0],
    nose: 1, ink: '#1B2A4A', lip: '#D93A2B', lipLine: '#8A1A14', gap: 11.5, ears: true, cheeks: true, ...options,
  };
  const { tone, w, jw, chin, top } = f;
  const T = top - 8;
  const outline = `M${-w}-4C${-w} ${T} ${w} ${T} ${w}-4C${w} 13 ${jw + 3} ${chin - 5} ${jw * 0.55} ${chin}Q0 ${chin + 3.5} ${-jw * 0.55} ${chin}C${-jw - 3} ${chin - 5} ${-w} 13 ${-w}-4Z`;
  const mid = (3 * T - 4) / 4;
  const n = f.nose;
  const shadow = `M${f.dx} ${mid}C${w / 2} ${mid} ${w} ${(T - 4) / 2} ${w}-4C${w} 13 ${jw + 3} ${chin - 5} ${jw * 0.55} ${chin}Q${jw * 0.25} ${chin + 1.7} 0 ${chin + 1.8}L${f.dx + 2} ${chin - 6}Q${f.dx + 4} 14 ${f.dx + 1} ${7 + 4 * n}Q${f.dx - 9 * n} ${7 + 4.5 * n} ${f.dx - 6.5 * n} ${4 + 2 * n}Q${f.dx - 2}-1 ${f.dx + 1.5}-10Z`;
  const ears = f.ears ? e(-w, 2, 5, 7.5, tone.base) + e(w, 2, 5, 7.5, tone.dark) + l(`M${-w - 1} 0V4`, tone.dark, 1.8) : '';
  const cheeks = f.cheeks ? `<g opacity=".55">${c(-w + 9, 11, 5.5, tone.cheek)}${c(w - 8, 11, 5.5, tone.cheek)}</g>` : '';
  const [bc, bw, slope] = f.brow;
  const brows = bw
    ? l(`M${-f.gap - 6} ${-11.5 - slope}Q${-f.gap}-15.5 ${-f.gap + 5} ${-12 + slope}M${f.gap - 5} ${-12 + slope}Q${f.gap}-15.5 ${f.gap + 6} ${-11.5 - slope}`, bc, bw)
    : '';
  const look = g(`translate(${f.dx} 0)`, EYES[f.eyes](-f.gap, f), EYES[f.eyesRight || f.eyes](f.gap, f), brows, MOUTHS[f.mouth](f));
  return ears + p(outline, tone.base) + p(shadow, tone.dark) + cheeks + look;
}

/** Neck, shaded under the chin; x,y: middle of its base. `flare` spreads it on bare shoulders. */
export function neck(x, y, tone, w = 11, h = 26, flare = 0) {
  const wide = w + flare;
  const [side, drop] = flare ? [y - 9, y + 4] : [y, y];
  const right = flare ? `V${side}Q${x + w} ${y} ${x + wide} ${drop}` : `V${y}`;
  const left = flare ? `Q${x - w} ${y} ${x - w} ${side}` : '';
  const shadow = `${x - w} ${y - h + 11}Q${x - w * 0.55} ${y - h + 20} ${x} ${y - h + 19}`;
  return p(`M${shadow}V${drop + 5}Q${x - wide / 2} ${drop + 5} ${x - wide} ${drop}${left}Z`, tone.base)
    + p(`M${x - w} ${y - h}H${x + w}${right}Q${x + wide / 2} ${drop + 5} ${x} ${drop + 5}V${y - h + 19}Q${x - w * 0.55} ${y - h + 20} ${x - w} ${y - h + 11}Z`, tone.dark);
}

/**
 * Forearm from the wrist x1,y1 to the elbow x2,y2 (usually below the slope); w: width at
 * the wrist; cuff: [colour, shade] or nothing. The underside is shaded, `up` shades the top.
 */
export function sleeve(x1, y1, x2, y2, w, [ink, shade], cuff, up = false) {
  const length = Math.round(Math.hypot(x2 - x1, y2 - y1));
  const turn = Math.round((Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI);
  const a = w / 2;
  const b = +(w * 0.72).toFixed(1);
  const t = a + 1.6;
  return `<g transform="translate(${x1} ${y1}) rotate(${turn})${up ? ' scale(1 -1)' : ''}">${
    p(`M0 ${-a}L${length} ${-b}V${b}L0 ${a}Z`, ink)}${p(`M0 ${+(a * 0.2).toFixed(1)}L${length} ${+(b * 0.2).toFixed(1)}V${b}L0 ${a}Z`, shade)}${
    cuff ? p(`M0 ${-t}H9V${t}H0Z`, cuff[0]) + p(`M0 ${+(t * 0.2).toFixed(1)}H9V${t}H0Z`, cuff[1]) : ''}</g>`;
}

/** Closed hand seen from the back of the fingers, 18 wide; the thumb is on the left. */
export const fist = (x, y, tone, turn = 0, k = 1) =>
  g(`translate(${x} ${y}) rotate(${turn}) scale(${k})`,
    `<rect x="-9" y="-8" width="19" height="16" rx="7" fill="${tone.base}"/>`,
    p('M3-8H3.5Q10-7.5 10 0Q10 7.5 3 8Q7 0 3-8Z', tone.dark),
    l('M-3.5-2.5V4.5M1-2.5V4.5M5.5-2V4', tone.line, 1.2, 'opacity=".55"'));

// ---- crowns --------------------------------------------------------------------------

/** King's crown: five points with pearls. w: half width, h: height; base on y = 0. */
export function crown(x, y, w = 25, h = 21, turn = 0, jewel = INKS.red) {
  const a = w * 0.52;
  const body = `M${-w} 0L${-w - 4} ${-h * 0.82}L${-a - 1} ${-h * 0.42}L0 ${-h * 1.12}L${a + 1} ${-h * 0.42}L${w + 4} ${-h * 0.82}L${w} 0Q0 7 ${-w} 0Z`;
  const right = `M0 ${-h * 1.12}L${a + 1} ${-h * 0.42}L${w + 4} ${-h * 0.82}L${w} 0Q${w / 2} 3.5 0 3.5Z`;
  return g(`translate(${x} ${y}) rotate(${turn})`,
    c(-w - 4, -h * 0.86, 3.4, INKS.lamp), c(0, -h * 1.16, 3.8, INKS.lamp), c(w + 4, -h * 0.86, 3.4, INKS.gold),
    p(body, INKS.lamp), p(right, INKS.gold),
    l(`M${-w - 0.6}-5Q0 1.5 ${w + 0.6}-5`, INKS.bronze, 1.6),
    e(0, -h * 0.4, 3.4, 4.4, jewel), c(-w * 0.62, -7.6, 2.1, jewel), c(w * 0.62, -7.6, 2.1, jewel));
}

/** Queen's diadem: a low band rising to one central ornament. */
export function diadem(x, y, w = 24, h = 17, turn = 0, jewel = INKS.red) {
  return g(`translate(${x} ${y}) rotate(${turn})`,
    p(`M${-w} 2Q${-w * 0.8}-8 ${-w * 0.62}-3Q${-w * 0.45}-${h * 0.75} ${-w * 0.27}-5Q${-w * 0.1}-${h * 0.7} 0-${h}Q${w * 0.1}-${h * 0.7} ${w * 0.27}-5Q${w * 0.45}-${h * 0.75} ${w * 0.62}-3Q${w * 0.8}-8 ${w} 2Q0-7 ${-w} 2Z`, INKS.lamp),
    p(`M0-${h}Q${w * 0.1}-${h * 0.7} ${w * 0.27}-5Q${w * 0.45}-${h * 0.75} ${w * 0.62}-3Q${w * 0.8}-8 ${w} 2Q${w / 2}-2.5 0-2.5Z`, INKS.gold),
    c(0, -h, 2.8, INKS.lamp), e(0, -7, 2.6, 3.4, jewel), c(-w * 0.45, -8, 1.9, '#fff'), c(w * 0.45, -8, 1.9, '#fff'));
}
