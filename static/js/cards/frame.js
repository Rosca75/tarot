// Everything that surrounds the picture: card stock, corner indexes, court panel and
// the enamel house-number frame of the trumps.

import { pip, suitInk } from './pips.js';

export const PAPER = '#F4F8FA';
const ENAMEL = '#17408B';
const ENAMEL_DARK = '#0F2F6B';
const NIGHT = '#1B2A4A';
const LAMP = '#FFC53D';

// Outlines of Bricolage Grotesque ExtraBold Condensed (OFL): [advance, path], capital
// height 100, top at y = 0. Drawn as paths so that an index never depends on a font.
const GLYPHS = {
  0: [75, 'M37 102Q29 102 23 99Q17 96 13 89Q9 83 8 73Q6 63 6 50Q6 32 9 20Q12 9 19 3Q27 -2 37 -2Q48 -2 55 4Q62 9 66 21Q69 32 69 50Q69 63 67 73Q65 83 61 89Q57 96 51 99Q45 102 37 102ZM37 84Q39 84 41 82Q42 81 43 77Q45 73 45 67Q46 60 46 52Q46 40 45 32Q44 24 42 20Q40 16 37 16Q35 16 33 19Q31 22 30 29Q29 37 29 50Q29 60 30 66Q30 73 31 77Q32 81 34 82Q35 84 37 84Z'],
  1: [46, 'M13 100V34H3V13Q8 13 12 10Q15 7 16 0H38V100Z'],
  2: [70, 'M6 100V77L28 55Q32 51 34 48Q37 44 38 41Q40 38 41 34Q42 31 42 28Q42 25 41 22Q40 20 38 19Q37 17 34 17Q32 17 30 18Q28 20 27 22Q26 25 26 29Q25 32 26 38L4 34Q3 23 6 15Q9 7 16 3Q23 -2 34 -2Q45 -2 52 2Q59 7 62 13Q65 20 65 27Q65 34 62 41Q59 48 54 54Q50 60 45 64Q40 69 37 72L27 81V82L65 81V100Z'],
  3: [69, 'M32 102Q24 102 18 100Q12 98 9 94Q5 90 3 83Q2 77 2 70L22 66Q22 69 23 73Q23 76 25 78Q26 81 28 82Q30 84 33 84Q35 84 37 83Q39 81 40 79Q41 76 41 72Q41 66 38 62Q36 57 30 55Q25 52 17 50V43L38 20V19L4 19V0H61V19L41 41V42Q49 44 55 48Q60 52 62 58Q65 64 65 72Q65 81 61 88Q57 95 50 99Q43 102 32 102Z'],
  4: [74, 'M2 82V59Q6 52 10 45Q13 37 16 29Q19 22 22 14Q24 7 25 0H62V100H38V18H37Q35 26 33 33Q31 41 28 48Q25 55 21 62V63H73V82Z'],
  5: [72, 'M35 102Q24 102 18 98Q11 95 8 89Q5 82 5 75L27 70Q27 76 29 80Q31 85 35 85Q39 85 42 80Q44 75 44 67Q44 63 43 60Q43 57 42 54Q41 52 39 50Q38 48 36 48Q34 48 33 49Q32 50 31 51Q30 52 30 55Q29 57 28 59H5L10 0H63V19H28L25 52H27Q29 42 34 36Q39 31 46 31Q53 31 58 36Q63 41 66 49Q68 57 68 67Q68 79 64 86Q61 94 54 98Q46 102 35 102Z'],
  6: [75, 'M39 102Q21 102 13 89Q6 76 6 51Q6 32 10 20Q13 8 21 3Q28 -2 39 -2Q43 -2 49 -1Q54 0 58 4Q63 7 66 13Q68 20 68 30L46 33Q46 27 45 23Q44 19 42 18Q40 16 38 16Q35 16 33 20Q30 24 29 30Q28 36 28 43Q28 50 28 55Q28 56 28 58Q28 60 28 61H30Q30 56 32 52Q33 48 36 45Q38 43 41 41Q44 40 48 40Q54 40 59 43Q65 47 68 53Q71 60 71 69Q71 75 69 81Q67 87 64 92Q60 97 54 99Q48 102 39 102ZM39 84Q41 84 43 83Q44 82 45 80Q46 77 47 75Q47 72 47 70Q47 65 46 62Q45 59 44 57Q42 55 39 55Q37 55 35 57Q34 58 33 62Q32 65 32 70Q32 73 32 75Q33 78 34 80Q35 82 36 83Q37 84 39 84Z'],
  7: [59, 'M11 100Q11 91 12 81Q13 71 16 60Q19 50 24 40Q29 30 35 20V19H2V0H57V20Q52 26 48 34Q44 43 41 53Q38 64 37 76Q35 87 35 100Z'],
  8: [73, 'M36 102Q28 102 21 99Q13 97 9 91Q4 85 4 75Q4 68 7 62Q9 57 13 54Q18 51 23 50V48L36 45L50 48V50Q55 50 59 54Q63 57 66 62Q68 67 68 75Q68 85 64 91Q59 97 51 99Q44 102 36 102ZM36 84Q37 84 39 84Q40 83 41 82Q42 81 43 79Q44 76 44 72Q44 67 42 64Q41 61 40 60Q38 59 36 59Q34 59 32 60Q30 61 30 64Q29 67 29 71Q29 75 29 77Q30 80 31 81Q32 83 33 83Q35 84 36 84ZM36 41Q38 41 39 40Q40 38 41 36Q42 33 42 29Q42 25 42 23Q41 21 40 19Q40 18 38 17Q37 16 36 16Q34 16 33 18Q31 19 31 22Q30 25 30 29Q30 33 31 36Q31 38 33 40Q34 41 36 41ZM36 55 23 50V48Q17 46 14 43Q10 40 8 36Q7 31 7 25Q7 15 11 9Q15 3 22 0Q29 -2 36 -2Q45 -2 52 1Q58 4 62 10Q66 16 66 25Q66 33 62 39Q58 45 50 48V50Z'],
  9: [75, 'M36 102Q32 102 26 101Q21 100 17 97Q12 93 9 87Q7 80 7 70L28 68Q28 73 29 76Q29 79 31 81Q32 83 33 83Q35 84 37 84Q39 84 41 82Q43 80 44 75Q46 71 46 65Q47 59 47 51Q47 49 47 47Q47 45 47 43Q47 41 47 40H44Q44 45 42 49Q41 53 39 55Q36 58 33 59Q30 60 26 60Q20 60 15 57Q10 54 7 47Q4 41 4 32Q4 26 6 20Q8 13 12 9Q15 4 22 1Q28 -2 36 -2Q48 -2 55 4Q62 10 66 21Q69 32 69 50Q69 68 65 80Q62 92 54 97Q47 102 36 102ZM35 45Q38 45 40 44Q41 42 42 38Q43 35 43 31Q43 27 42 23Q42 20 40 18Q38 16 36 16Q33 16 32 17Q30 18 30 21Q29 23 28 25Q28 28 28 31Q28 35 29 38Q30 42 31 43Q33 45 35 45Z'],
  A: [77, 'M1 100 20 0H57L75 100H50L39 18H37L26 100ZM19 83V68H59V83Z'],
  B: [79, 'M8 100V0H40Q46 0 52 1Q58 3 62 6Q67 9 70 15Q72 20 72 27Q72 34 70 38Q68 43 63 45Q59 47 52 48V50Q64 51 70 57Q76 63 76 73Q76 82 72 88Q68 94 60 97Q53 100 42 100ZM31 82H40Q46 82 49 79Q52 76 52 70Q52 65 48 61Q44 57 39 57H31ZM31 42H36Q43 42 46 40Q49 37 49 30Q49 24 46 21Q44 18 38 18H31Z'],
  C: [77, 'M41 102Q32 102 25 99Q18 95 14 89Q9 82 8 72Q6 63 6 51Q6 39 8 29Q10 19 14 12Q18 5 25 2Q32 -2 42 -2Q50 -2 56 1Q62 4 66 9Q70 14 71 21Q72 28 72 35L50 38Q51 30 49 25Q48 20 45 18Q43 16 40 16Q38 16 36 18Q34 20 32 24Q31 28 30 34Q29 41 29 49Q29 62 31 70Q32 77 35 80Q38 83 41 83Q45 83 47 80Q50 76 51 70Q52 63 51 56L73 59Q74 68 73 76Q72 84 68 90Q64 95 58 99Q51 102 41 102Z'],
  D: [81, 'M20 100V82H37Q42 82 45 78Q48 75 50 68Q52 60 52 50Q52 42 51 36Q50 30 48 26Q46 22 43 20Q40 18 36 18H20V0H36Q47 0 56 6Q65 12 70 23Q75 34 75 50Q75 64 72 73Q70 82 65 87Q60 92 55 95Q50 98 45 99Q41 100 38 100ZM8 100V0H31V100Z'],
  E: [64, 'M8 100V0H32V100ZM24 100V82H60V100ZM24 58V40H55V58ZM24 18V0H60V18Z'],
  F: [61, 'M8 100V0H31V100ZM19 62V44H55V62ZM19 18V0H58V18Z'],
  G: [80, 'M35 102Q24 102 18 95Q11 88 9 76Q6 64 6 50Q6 39 7 30Q9 20 13 13Q17 6 25 2Q32 -2 43 -2Q53 -2 59 1Q66 5 69 10Q73 15 73 21Q74 28 73 34L51 36Q52 31 51 26Q50 22 48 19Q45 16 42 16Q37 16 35 20Q32 23 31 30Q29 38 29 49Q29 59 30 66Q31 73 33 77Q34 81 37 82Q39 84 41 84Q45 84 47 82Q50 80 51 76Q53 71 53 66H41V49H74V66V100H60L60 71H58Q57 81 55 88Q53 95 48 98Q43 102 35 102Z'],
  H: [82, 'M51 100V0H74V100ZM8 100V0H31V100ZM22 58V39H60V58Z'],
  I: [40, 'M8 100V0H32V100Z'],
  J: [52, 'M2 101 2 78Q3 78 4 78Q5 78 6 78Q11 78 14 77Q17 76 18 72Q20 69 20 64V0H44V65Q44 78 40 86Q36 94 29 98Q21 101 9 101Q8 101 7 101Q5 101 2 101Z'],
  K: [79, 'M8 100V0H31V45Q35 41 38 37Q41 32 43 27Q45 21 47 15Q48 8 49 0H74Q73 8 71 15Q69 23 65 29Q62 35 57 40Q52 46 46 49V51Q51 51 55 52Q60 53 63 55Q66 58 68 62Q71 67 71 74L75 100H50L49 82Q48 73 47 68Q46 64 43 62Q41 60 36 60H31V100Z'],
  L: [60, 'M8 100V0H31V100ZM13 100V80H58V100Z'],
  M: [113, 'M8 100V0H41L55 75H57L72 0H105V100H84L85 23H83L68 100H46L30 23H28L30 100Z'],
  N: [89, 'M8 100V0H35L59 63H61L59 0H81V100H55L30 33H28L30 100Z'],
  O: [81, 'M40 102Q31 102 25 99Q18 96 14 89Q10 83 8 73Q6 63 6 50Q6 32 10 20Q13 9 21 3Q29 -2 40 -2Q49 -2 56 1Q62 4 67 10Q71 17 73 26Q75 36 75 50Q75 63 73 73Q71 83 67 89Q62 96 56 99Q49 102 40 102ZM40 84Q44 84 46 80Q49 77 50 69Q52 62 52 51Q52 40 50 32Q49 24 46 20Q44 16 40 16Q37 16 34 20Q32 24 31 31Q30 39 30 50Q30 58 30 64Q31 71 32 75Q33 80 36 82Q38 84 40 84Z'],
  P: [79, 'M26 76V57H37Q44 57 48 53Q52 48 52 38Q52 28 48 23Q45 18 37 18H26V0H39Q45 0 52 2Q58 3 64 8Q69 12 73 19Q76 27 76 38Q76 52 71 60Q65 68 56 72Q46 76 34 76ZM8 100V0H31V100Z'],
  Q: [82, 'M74 121Q66 122 60 123Q54 123 49 123Q44 122 40 121Q35 121 31 120Q26 119 21 119Q15 119 8 119V100Q12 101 17 100Q22 100 26 100Q30 99 34 99Q38 98 42 97Q45 96 47 95V93Q37 96 30 95Q22 94 18 89Q13 85 11 78Q8 72 7 64Q6 56 6 48Q6 37 8 28Q10 18 14 12Q18 5 25 2Q31 -2 41 -2Q53 -2 61 4Q68 10 72 21Q76 32 76 49Q76 63 74 72Q71 82 66 88Q60 93 53 97Q45 100 35 102V103Q40 104 45 104Q49 105 53 105Q57 104 62 104Q67 103 74 102ZM41 84Q45 84 47 80Q50 77 51 69Q52 62 52 51Q52 39 51 32Q49 24 47 20Q45 16 41 16Q38 16 35 20Q33 24 32 32Q30 40 30 52Q30 63 31 70Q33 77 35 80Q38 84 41 84Z'],
  R: [79, 'M8 100V0H39Q42 0 46 0Q50 1 55 2Q60 4 64 7Q68 10 71 16Q74 22 74 31Q74 35 73 39Q72 43 69 47Q67 50 63 52Q59 55 53 56V57Q60 58 63 62Q67 65 69 70Q70 75 72 81L76 100H52L49 84Q48 79 47 75Q45 70 43 68Q41 65 36 65H31V100ZM31 50H36Q44 50 47 46Q50 42 50 33Q50 26 47 22Q44 18 37 18H31Z'],
  S: [74, 'M38 102Q27 102 20 99Q13 96 10 91Q6 86 5 80Q4 74 5 68L26 66Q26 71 27 75Q28 79 30 82Q33 85 38 85Q40 85 42 84Q44 83 46 81Q47 79 47 75Q47 70 45 67Q43 64 39 61Q34 58 29 55Q24 52 20 49Q15 46 12 43Q8 39 6 35Q5 30 5 24Q5 17 8 11Q12 5 19 2Q26 -2 36 -2Q49 -2 56 3Q63 7 66 14Q70 21 69 30L48 32Q49 29 48 26Q47 23 46 21Q44 18 42 17Q39 16 36 16Q33 16 31 17Q29 18 28 20Q27 22 27 24Q27 28 29 30Q32 33 35 35Q39 37 42 39Q47 42 52 45Q57 48 61 52Q65 57 68 62Q70 67 70 74Q70 82 67 88Q64 94 57 98Q50 102 38 102Z'],
  T: [66, 'M22 100V0H45V100ZM1 19V0H65V19Z'],
  U: [81, 'M41 102Q32 102 26 99Q20 96 16 92Q12 88 10 83Q9 78 8 73Q8 69 8 66V0H31V67Q31 73 32 76Q33 79 35 80Q38 82 41 82Q44 82 46 80Q48 79 49 76Q50 73 50 67V0H74V66Q74 85 65 93Q56 102 41 102Z'],
  V: [76, 'M22 100 1 0H26L37 82H39L50 0H75L54 100Z'],
  W: [116, 'M18 100 2 0H28L36 80H38L45 0H73L80 80H82L91 0H115L98 100H67L60 19H58L50 100Z'],
  X: [81, 'M1 100 26 50 1 0H30L39 38H42L51 0H81L55 50L81 100H51L42 61H39L30 100Z'],
  Y: [82, 'M30 100V68L0 0H29L42 54H43L55 0H82L54 68V100Z'],
  Z: [64, 'M3 100V81L35 21V19H5V0H60V19L28 79V81H61V100Z'],
};

/** Can this text be drawn with the embedded outlines? */
const drawable = (text) => [...text].every((ch) => GLYPHS[ch]);

/** Text of `size` units (capital height) centred on cx, top at y, never wider than `max`. */
export function lettering(text, cx, y, size, fill, max = 46) {
  if (!drawable(text)) {
    return `<text x="${cx}" y="${y + size}" font-size="${size * 1.4}" font-weight="800" text-anchor="middle" fill="${fill}">${escapeXml(text)}</text>`;
  }
  const gap = text.length > 1 ? -4 : 0;
  const width = [...text].reduce((w, ch) => w + GLYPHS[ch][0] + gap, -gap);
  const k = size / 100;
  const kx = Math.min(k, max / width);
  let x = 0;
  const paths = [...text].map((ch) => {
    const d = `<path d="${GLYPHS[ch][1]}"${x ? ` transform="translate(${x})"` : ''}/>`;
    x += GLYPHS[ch][0] + gap;
    return d;
  });
  return `<g fill="${fill}" transform="translate(${(cx - (width * kx) / 2).toFixed(2)} ${y}) scale(${kx.toFixed(3)} ${k})">${paths.join('')}</g>`;
}

export function escapeXml(text) {
  return String(text).replace(/[&<>"']/g, (ch) => `&#${ch.charCodeAt(0)};`);
}

/** Repeats a corner drawing, turned, in the opposite corner. */
export const bothEnds = (content) => `${content}<g transform="rotate(180 100 180)">${content}</g>`;

/** Complete <svg> element around the inside of a card. */
export function sheet(content, title, stock = PAPER) {
  const name = title ? `role="img" aria-label="${escapeXml(title)}"` : 'aria-hidden="true"';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 360" class="card-svg" focusable="false" ${name}><rect width="200" height="360" rx="13" fill="${stock}"/>${content}<rect x=".75" y=".75" width="198.5" height="358.5" rx="12.3" fill="none" stroke="${NIGHT}" stroke-opacity=".28" stroke-width="1.5"/></svg>`;
}

/** Corner index of a suit card: big character, suit symbol below. */
export function suitIndex(text, suit, fourColours) {
  const [ink] = suitInk(suit, fourColours);
  return bothEnds(lettering(text, 27, 15, 40, ink, 37) + pip(suit, 27, 80, 32, { fourColours, flat: true }));
}

// The court panel leaves a notch for each index; it is its own image when turned by 180°.
const PANEL =
  'M66 11H179Q189 11 189 21V246Q189 256 179 256H153Q143 256 143 266V339Q143 349 133 349H21Q11 349 11 339V114Q11 104 21 104H47Q57 104 57 94V21Q57 11 66 11Z';
// The two halves meet on a slope, which the riders use as their road.
export const SLOPE = { left: 196, right: 164 };

/** Double-headed court: `half` is drawn for the upper half and repeated, turned. */
export function courtPanel(half, { bg, line, road }) {
  const { left, right } = SLOPE;
  return `<clipPath id="panel"><path d="${PANEL}"/></clipPath><clipPath id="half"><path d="M0 0H200V${right - 2}L0 ${left + 2}Z"/></clipPath>
<g clip-path="url(#panel)"><rect width="200" height="360" fill="${bg}"/><g id="figure" clip-path="url(#half)">${half}</g><use href="#figure" transform="rotate(180 100 180)"/>
<path d="M0 ${left + 2}L200 ${right - 2}" stroke="${PAPER}" stroke-width="7"/><path d="M0 ${left + 2}L200 ${right - 2}" stroke="${road}" stroke-width="2.6"/></g>
<path d="${PANEL}" fill="none" stroke="${line}" stroke-width="2.4"/>`;
}

const STAR = 'M0-10L2.9-3.6 9.7-2.9 4.6 1.7 6.1 8.4 0 4.9-6.1 8.4-4.6 1.7-9.7-2.9-2.9-3.6Z';
const star = (x, y, k, fill) => `<path d="${STAR}" transform="translate(${x} ${y}) scale(${k})" fill="${fill}"/>`;

// A trump is a Paris house-number plaque: blue enamel, white numeral. An oudler wears a
// gold star just under its numeral, where it stays visible in a fanned hand.
function plaque(main, dark, art) {
  return `<rect x="7" y="7" width="186" height="346" rx="8" fill="${main}"/><path d="M193 15V345Q193 353 185 353H15Q7 353 7 345Z" fill="${dark}"/>
<rect x="10.5" y="10.5" width="179" height="339" rx="5.5" fill="none" stroke="${PAPER}" stroke-opacity=".55" stroke-width="1.2"/>
<clipPath id="window"><rect x="16.8" y="57.3" width="166.4" height="245.4" rx="3"/></clipPath>
<g clip-path="url(#window)"><g transform="translate(16.8 57.3) scale(1.04)">${art}</g></g>`;
}

export function trumpFrame(n, art, oudler) {
  const screw = `<circle cx="182" cy="18" r="2.2" fill="${PAPER}" fill-opacity=".7"/><circle cx="182" cy="49" r="2.2" fill="${PAPER}" fill-opacity=".7"/>`;
  const badge = oudler
    ? `<circle cx="33" cy="73" r="14" fill="${ENAMEL}"/><circle cx="33" cy="73" r="14" fill="none" stroke="${PAPER}" stroke-width="1.4"/>${star(33, 73.5, 1.05, LAMP)}`
    : '';
  return plaque(ENAMEL, ENAMEL_DARK, art) + bothEnds(lettering(String(n), 37.5, 15, 37, PAPER, 41) + screw + badge);
}

/** The Excuse: lamp-yellow enamel, a star as index and its name in the bands. */
export function excuseFrame(art, label) {
  const size = Math.min(27, Math.round(180 / label.length));
  const text = `<text x="121" y="${34 + Math.round(size * 0.34)}" font-family="Shrikhand, Georgia, serif" font-size="${size}" text-anchor="middle" fill="${NIGHT}">${escapeXml(label)}</text>`;
  return plaque(LAMP, '#F0AE1E', art) + bothEnds(star(35, 34.5, 1.9, NIGHT) + star(35, 34.5, 1.05, PAPER) + text);
}
