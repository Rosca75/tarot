// Geometry of the table: card sizes and places, computed from the window, the number of
// players and the number of cards. Everything else is plain CSS using these variables.

const clamp = (min, value, max) => Math.min(max, Math.max(min, value));

/** Where each seat is drawn: seat 1 is on the right, then around anticlockwise. */
export const PLACES = {
  3: ['me', 'right', 'left'],
  4: ['me', 'right', 'top', 'left'],
  5: ['me', 'right', 'top-right', 'top-left', 'left'],
};

/** Places of the cards of a trick, in card widths from the centre, with a slight tilt. */
export const SPOTS = {
  3: [[0, 0.62, -1], [1.08, -0.34, 3], [-1.08, -0.34, -3]],
  4: [[0, 0.68, -1], [1.14, 0, 3], [0, -0.68, 1], [-1.14, 0, -3]],
  5: [[0, 0.68, -1], [1.24, 0.12, 4], [0.62, -0.7, 2], [-0.62, -0.7, -2], [-1.24, 0.12, -4]],
};

const BAR = 52;
const STRIP = 44;

/** Sizes in pixels for a window of width × height. */
export function measure({ width, height, players, coach }) {
  const tight = height < 700;
  // On a big window texts and buttons grow too, otherwise they look lost around the cards.
  const ui = Math.round(clamp(1, Math.min(height / 900, width / 1280), 1.5) * 100) / 100;
  const bar = Math.round(BAR * ui);
  const strip = Math.round(STRIP * ui);
  const side = coach ? clamp(236, width * 0.21, 310 * ui) : 0;
  const hand = Math.round(clamp(84, Math.min(height * 0.148, width * 0.105), 210));
  const handHeight = Math.round(hand * 1.8 * 0.88 + 12);
  const zoneW = width - side;
  const zoneH = height - bar - strip - handHeight;
  const face = Math.round(clamp(58, height * 0.098, 140));
  const topH = players === 3 ? 14 : face + 18;
  const room = zoneH - topH - 14;
  const spots = SPOTS[players];
  const tall = 1.8 + Math.max(...spots.map((s) => s[1])) - Math.min(...spots.map((s) => s[1])) + 0.14;
  const wide = 1 + 2 * Math.max(...spots.map((s) => s[0]));
  const trick = Math.floor(clamp(54, Math.min(room / tall, (zoneW - 2 * (face + 44)) / wide), hand * 0.96));
  const top = Math.max(...spots.map((s) => -s[1]));
  const bottom = Math.max(...spots.map((s) => s[1]));
  return {
    tight, side, hand, handHeight, zoneW, zoneH, face, topH, trick, bar, strip, ui,
    centreY: Math.round(topH + room / 2 + ((top - bottom) * trick) / 2 + 4),
  };
}

/** Writes the sizes as CSS variables on the root of the screen. */
export function applyMeasure(root, m) {
  const px = {
    '--hand-w': m.hand, '--hand-h': m.handHeight, '--trick-w': m.trick, '--face': m.face,
    '--side-w': m.side, '--centre-y': m.centreY, '--zone-w': m.zoneW, '--zone-h': m.zoneH,
    '--top-h': m.topH, '--bar-h': m.bar, '--strip-h': m.strip,
  };
  for (const [name, value] of Object.entries(px)) root.style.setProperty(name, `${value}px`);
  root.style.setProperty('--ui', String(m.ui));
  root.classList.toggle('is-tight', m.tight);
  root.classList.toggle('is-narrow', m.zoneW < 820);
}

/**
 * Fan of the hand: for each card its left edge, drop and angle. `groups` gives the suit of each
 * card; a small gap separates two suits, which makes a long hand much easier to read.
 */
export function fan(groups, width, cardW) {
  const n = groups.length;
  if (!n) return [];
  const breaks = groups.reduce((sum, g, i) => sum + (i && g !== groups[i - 1] ? 1 : 0), 0);
  const gap = n > 1 ? 0.35 : 0;
  const step = n > 1 ? Math.min(cardW * 0.6, (width - cardW) / (n - 1 + breaks * gap)) : 0;
  const total = step * (n - 1 + breaks * gap) + cardW;
  const bend = Math.min(1, total / width);
  let x = (width - total) / 2;
  return groups.map((g, i) => {
    if (i) x += step * (g !== groups[i - 1] ? 1 + gap : 1);
    const at = n > 1 ? ((x + cardW / 2 - width / 2) / (width / 2)) : 0;
    return { x, y: at * at * cardW * 0.13 * bend, angle: at * 3.2 * bend };
  });
}
