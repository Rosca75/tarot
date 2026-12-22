// The four suit symbols and the number cards 1-10.
// Every symbol is drawn in a box of about 100 x 100 centred on 0,0. The right half is
// printed a second time in a darker ink: this two-ink split is shared with the faces of
// the court cards and gives the whole deck its screen-print look.

const SHAPES = {
  S: 'M0-50C9-29 47-12 47 14C47 30 35 39 23 39C14 39 8 35 5 29C6 39 11 46 19 50H-19C-11 46-6 39-5 29C-8 35-14 39-23 39C-35 39-47 30-47 14C-47-12-9-29 0-50Z',
  H: 'M0 48C-10 31-48 10-48-18C-48-36-36-46-23-46C-12-46-4-39 0-28C4-39 12-46 23-46C36-46 48-36 48-18C48 10 10 31 0 48Z',
  D: 'M0-51Q15-22 40 0Q15 22 0 51Q-15 22-40 0Q-15-22 0-51Z',
  C: 'M0-50A22.5 22.5 0 0 1 17-13A22.5 22.5 0 1 1 5 25C6 37 11 46 19 50H-19C-11 46-6 37-5 25A22.5 22.5 0 1 1-17-13A22.5 22.5 0 0 1 0-50Z',
};

const RIGHT_HALF = {
  S: 'M0-50C9-29 47-12 47 14C47 30 35 39 23 39C14 39 8 35 5 29C6 39 11 46 19 50H0Z',
  H: 'M0 48C10 31 48 10 48-18C48-36 36-46 23-46C12-46 4-39 0-28Z',
  D: 'M0-51Q15-22 40 0Q15 22 0 51Z',
  C: 'M0-50A22.5 22.5 0 0 1 17-13A22.5 22.5 0 1 1 5 25C6 37 11 46 19 50H0Z',
};

const INK = {
  S: ['#1B2A4A', '#101B33'],
  H: ['#D93A2B', '#B92A20'],
  D: ['#D93A2B', '#B92A20'],
  C: ['#1B2A4A', '#101B33'],
};
const INK_FOUR = {
  S: ['#151C2E', '#080C17'],
  H: ['#D93A2B', '#B92A20'],
  D: ['#1583D6', '#0C68B0'],
  C: ['#1E8A50', '#126B3B'],
};

/** Main and shadow ink of a suit. */
export function suitInk(suit, fourColours = false) {
  return (fourColours ? INK_FOUR : INK)[suit];
}

/** One suit symbol of `size` units centred on x,y. `flat` drops the second ink. */
export function pip(suit, x, y, size, { fourColours = false, turned = false, flat = false } = {}) {
  const [main, dark] = suitInk(suit, fourColours);
  const k = +(size / 100).toFixed(3);
  const turn = turned ? ' rotate(180)' : '';
  const second = flat ? '' : `<path d="${RIGHT_HALF[suit]}" fill="${dark}"/>`;
  return `<g transform="translate(${x} ${y})${turn} scale(${k})"><path d="${SHAPES[suit]}" fill="${main}"/>${second}</g>`;
}

// Classic arrangements. L / M / R columns, positions from top to bottom.
const L = 73;
const M = 100;
const R = 127;
const TOP = 58;
const LOW = 302;
const A = 139.3; // second row out of four
const B = 220.7; // third row out of four
const corners = [[L, TOP], [R, TOP], [L, LOW], [R, LOW]];
const sides = [[L, 180], [R, 180]];
const eight = [...corners, [L, A], [R, A], [L, B], [R, B]];

const LAYOUT = {
  2: [[M, TOP], [M, LOW]],
  3: [[M, TOP], [M, 180], [M, LOW]],
  4: corners,
  5: [...corners, [M, 180]],
  6: [...corners, ...sides],
  7: [...corners, ...sides, [M, 119]],
  8: [...corners, ...sides, [M, 119], [M, 241]],
  9: [...eight, [M, 180]],
  10: [...eight, [M, 98.7], [M, 261.3]],
};

/** Positions of the symbols of a number card (exported for the tests). */
export function pipLayout(rank) {
  return rank === 1 ? [[M, 180]] : LAYOUT[rank];
}

// The 1 is a single large symbol engraved like a Paris tree grate: rings that follow
// its outline, crossed by a fan of slots.
function ace(suit, fourColours) {
  const [main, dark] = suitInk(suit, fourColours);
  const paper = '#F4F8FA';
  const cy = { S: 4, H: -6, D: 0, C: 2 }[suit];
  let slots = '';
  for (let i = 0; i < 24; i++) {
    const long = i % 2 === 0;
    slots += `<path d="M0-${long ? 13 : 19}V-46" transform="translate(0 ${cy}) rotate(${i * 15})"/>`;
  }
  const ring = (k, w) =>
    `<path d="${SHAPES[suit]}" transform="translate(0 ${(cy * (1 - k)).toFixed(1)}) scale(${k})" fill="none" stroke="${paper}" stroke-width="${(w / k).toFixed(1)}"/>`;
  return `<clipPath id="ace"><path d="${SHAPES[suit]}" transform="translate(0 ${(cy * 0.26).toFixed(1)}) scale(.74)"/></clipPath>
<g transform="translate(100 180) scale(1.34)"><path d="${SHAPES[suit]}" fill="${main}"/><path d="${RIGHT_HALF[suit]}" fill="${dark}"/>${ring(0.86, 1.6)}
<g clip-path="url(#ace)" stroke="${paper}" stroke-width="1.7" stroke-linecap="round">${slots}</g>
<circle cy="${cy}" r="10" fill="${main}" stroke="${paper}" stroke-width="1.6"/><circle cy="${cy}" r="3.6" fill="${paper}"/></g>`;
}

/** Centre of a number card: symbols of ranks 1..10. */
export function pipArt(suit, rank, fourColours = false) {
  if (rank === 1) return ace(suit, fourColours);
  const size = rank <= 3 ? 58 : rank <= 6 ? 44 : rank <= 8 ? 42 : 38;
  return LAYOUT[rank].map(([x, y]) => pip(suit, x, y, size, { fourColours, turned: y > 181 })).join('');
}
