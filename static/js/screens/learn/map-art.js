// The folded paper plan under the stops: blocks, parks, the Seine, bridges and the route.
export const MAP = { width: 1200, height: 720 };

// Three streets walked like a ribbon: left to right, back, and left to right again.
const COLUMNS = [160, 453, 747, 1040];
const ROWS = [118, 350, 582];
export const STOPS = ROWS.flatMap((y, row) => (row === 1 ? [...COLUMNS].reverse() : COLUMNS).map((x, i) => [x, y + (i % 2 ? 10 : -6)]));

const LAND = '#EEF1EA';
const BLOCK = '#E8DDC8';
const ROOF = '#BCCAD4';
const PARK = '#BFDDB6';
const TREE = '#8FC08A';
const WATER = '#A6D4EA';
const ROAD = '#FFFFFF';
const EDGE = '#C6D1D8';

/** Path of the route between stop i and stop i + 1. */
function leg(i) {
  const [x1, y1] = STOPS[i];
  const [x2, y2] = STOPS[i + 1];
  if (i % 4 !== 3) return `M${x1} ${y1} Q${(x1 + x2) / 2} ${(y1 + y2) / 2 + (i % 2 ? -26 : 26)} ${x2} ${y2}`;
  const out = i === 3 ? 118 : -118;
  return `M${x1} ${y1} C${x1 + out} ${y1 + 30} ${x2 + out} ${y2 - 30} ${x2} ${y2}`;
}

const stroke = (d, colour, width, more = '') =>
  `<path d="${d}" fill="none" stroke="${colour}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"${more}/>`;
const rect = (x, y, w, hgt, fill, turn = 0) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${hgt}" rx="7" fill="${fill}"${turn ? ` transform="rotate(${turn} ${x + w / 2} ${y + hgt / 2})"` : ''}/>`;

// [x, y, width, height, turn]: blocks of houses, each drawn with its courtyard.
const BLOCKS = [
  [22, 20, 70, 62, 0], [232, 16, 76, 50, 0], [322, 14, 70, 60, 3], [530, 18, 74, 52, 0], [618, 14, 66, 58, -3], [826, 16, 72, 54, 0],
  [912, 14, 70, 56, 4], [1118, 18, 62, 66, 0], [20, 160, 58, 62, 0], [250, 168, 112, 34, 2], [548, 172, 110, 34, -2], [842, 166, 108, 38, 2],
  [18, 318, 52, 88, 0], [246, 398, 66, 58, 0], [326, 404, 60, 54, -3], [540, 296, 118, 22, 0], [838, 398, 70, 56, 0], [922, 404, 56, 52, 4],
  [1130, 300, 52, 96, 0], [1128, 486, 54, 80, 0], [232, 494, 110, 40, 2], [836, 494, 60, 42, 0], [906, 492, 66, 46, -2],
  [250, 640, 74, 58, 0], [338, 644, 58, 54, 3], [838, 640, 66, 58, 0], [1122, 632, 60, 66, 0],
];
const PARKS = [[540, 402, 124, 122, 0], [536, 630, 140, 72, 0], [18, 640, 66, 60, 0]];
const TREES = [[566, 430], [604, 418], [640, 440], [572, 478], [642, 486], [610, 506], [566, 656], [604, 680], [648, 656], [50, 670],
  [360, 214], [398, 208], [700, 306], [66, 300], [1096, 430], [760, 470], [440, 470]];

const block = ([x, y, w, hgt, turn]) => rect(x, y, w, hgt, BLOCK, turn)
  + rect(x + 7, y + 7, w - 14, hgt - 14, ROOF, turn) + (hgt > 45 ? rect(x + w / 2 - 11, y + hgt / 2 - 9, 22, 18, BLOCK, turn) : '');
const tree = ([x, y]) => `<circle cx="${x}" cy="${y}" r="11" fill="${TREE}"/><circle cx="${x - 3}" cy="${y - 4}" r="5" fill="#A9D3A0"/>`;

const SEINE = 'M-20 262 C180 214 330 262 520 246 S860 214 1010 250 S1160 268 1220 236';

function seine() {
  const boat = '<g transform="translate(300 240) rotate(3)"><path d="M-34 0H34L24 13H-26Z" fill="#17408B"/><path d="M-20 -9H16V0H-20Z" fill="#F4F8FA"/><path d="M-14 -6h5v4h-5Z M-4 -6h5v4h-5Z M6 -6h5v4h-5Z" fill="#17408B"/></g>';
  const waves = [[90, 246], [420, 256], [700, 232], [880, 236], [1000, 252]].map(([x, y]) =>
    stroke(`M${x} ${y}q7 -6 14 0t14 0`, '#DDF0F8', 3)).join('');
  return stroke(SEINE, '#C9B79A', 58) + stroke(SEINE, WATER, 48) + waves + boat;
}

const fold = (x) => `<path d="M${x} 0V720" stroke="#1B2A4A" stroke-opacity=".07" stroke-width="2"/><rect x="${x}" width="26" height="720" fill="#1B2A4A" fill-opacity=".025"/>`;
const label = (text, x, y, turn) => `<text x="${x}" y="${y}" transform="rotate(${turn} ${x} ${y})" class="lstreet">${text}</text>`;

/** The plan as an SVG string. `reached`: index of the next stop; the route is solid up to it. */
export function planSvg(reached, [first, bridge, quay]) {
  const legs = STOPS.slice(0, -1).map((_, i) => leg(i));
  const walked = legs.slice(0, reached).join(' ');
  const ahead = legs.slice(reached).join(' ');
  return `<svg class="lplan-art" viewBox="0 0 ${MAP.width} ${MAP.height}" aria-hidden="true">
<rect width="1200" height="720" fill="${LAND}"/>${PARKS.map((p) => rect(...p.slice(0, 4), PARK, p[4])).join('')}${BLOCKS.map(block).join('')}
${seine()}${TREES.map(tree).join('')}
${stroke(legs.join(' '), EDGE, 40)}${stroke(legs.join(' '), ROAD, 33)}
${ahead ? stroke(ahead, '#8A9AA5', 5, ' stroke-dasharray="1 15"') : ''}${walked ? stroke(walked, '#D93A2B', 8) : ''}
${label(first, 252, 98, 3)}${label(bridge, 1152, 150, 78)}${label(quay, 588, 284, 0)}
${[300, 600, 900].map(fold).join('')}<path d="M0 360H1200" stroke="#1B2A4A" stroke-opacity=".07" stroke-width="2"/></svg>`;
}
