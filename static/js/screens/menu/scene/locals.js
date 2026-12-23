// The regulars: Colette behind her cards and Gaston the pigeon, full body.
import colette from '../../../characters/colette.js';
import { INK, WHITE, circle, oval, shape, line, group } from '../../../characters/parts.js';
import { rect, group as at, times } from '../../../cards/trumps-kit.js';

const FUR = '#252B3F';
const RIM = '#3E4766';

// A small card seen from the back.
const back = (angle) => at(`rotate(${angle} 0 34)`, rect(-13, -26, 26, 46, '#C9D4DC', 3.4), rect(-13, -27, 26, 46, WHITE, 3.4), rect(-10.4, -24.4, 20.8, 40.8, '#17408B', 2),
  times(3, (r) => circle(0, -16 + r * 12, 3.6, '#5C86D0') + circle(0, -16 + r * 12, 1.4, '#17408B')));

/** Colette sitting at the table: 170 × 160 units; mood as in the portraits. */
export function coletteSvg(mood = 'idle') {
  const tail = group('mn-tail', line('M126 150C160 146 164 116 152 100C146 90 150 80 159 84', RIM, 13) + line('M126 150C160 146 164 116 152 100C146 90 150 80 159 84', FUR, 10));
  const paw = (x, y, k) => at(`translate(${x} ${y}) scale(${k} 1)`, oval(0, 0, 12, 9, RIM), oval(0, -0.8, 10.8, 8, FUR), line('M-4 1V6M1.6 1.4V6.4', RIM, 1.6));
  const sitter = colette.draw(mood).replace(/<g class="ch-tail">.*?<\/g>/, '');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 170 160" class="mn-svg ch ch-colette ch-mood-${mood}" aria-hidden="true" focusable="false">`
    + '<defs><clipPath id="mn-colette"><path d="M-30-30H150V84H88C108 92 120 112 121 150H-1C0 112 12 92 32 84H-30Z"/></clipPath></defs>'
    + `${tail}<g transform="translate(20 6) scale(1.06)"><g clip-path="url(#mn-colette)">${shape('M-1 150C0 104 24 86 60 86S120 104 121 150Z', WHITE)}${sitter}`
    + `${rect(0, 121, 120, 24, WHITE)}${line('M-6 126Q60 133 126 126M-6 137Q60 144 126 137', INK, 4.5)}</g></g>`
    + `<g class="mn-paws" transform="translate(84 134)">${[-26, -9, 8, 25].map(back).join('')}${paw(-17, 14, 1)}${paw(19, 15, -1)}</g></svg>`;
}

const BODY = '#7F93B5';
const WING = '#6A7D9F';
const WING2 = '#54658A';
const HEAD = '#9AAECB';

/** Gaston walking to the right: 180 × 160 units, feet on y = 154. Legs, head and wing are groups. */
export function gastonSvg() {
  const leg = (x, cls) => group(cls, line(`M${x} 118L${x + 2} 148M${x + 2} 148L${x + 17} 152M${x + 2} 148L${x + 12} 145M${x + 2} 148L${x - 8} 152`, '#E0705A', 5));
  const body = shape('M8 104L4 92L48 78C64 56 86 60 104 56C124 58 134 74 130 92C126 114 104 126 80 124C56 122 34 112 8 104Z', BODY)
    + shape('M8 104L4 92L34 84L42 112Z', WING2) + shape('M130 92C126 114 104 126 80 124C66 122 52 118 40 114C74 118 110 106 124 74C130 80 131 86 130 92Z', '#94A7C6');
  const neck = shape('M94 62C97 44 104 34 112 28L146 48C143 62 140 76 133 87C126 96 98 86 94 62Z', '#1F8A68')
    + shape('M95 66C102 78 122 84 138 77C136 82 134 86 131 89C122 96 100 86 95 66Z', '#7D55B8') + line('M100 56C108 68 124 74 137 66', '#2FA882', 3);
  const wing = group('gs-wing', shape('M22 100C40 72 70 66 98 72C104 90 88 108 62 108C46 108 32 106 22 100Z', WING)
    + line('M34 98C50 82 70 78 90 80M44 103C58 92 74 88 92 90', WING2, 5) + shape('M22 100C32 92 40 86 48 84C44 92 46 100 52 107C40 107 30 105 22 100Z', WING2));
  const face = circle(124, 40, 23, HEAD) + shape('M103 46C107 60 122 66 136 60L132 68C118 72 104 62 101 50Z', HEAD)
    + shape('M143 38C157 37 165 43 168 50C158 52 148 52 141 49Z', '#3F4860') + shape('M141 38C144 30 154 32 154 39C150 43 145 43 141 42Z', WHITE)
    + group('ch-eyes', circle(130, 37, 8.6, WHITE) + circle(131.4, 37, 6.4, '#F2902B') + circle(132.4, 37, 3.8, INK) + circle(134, 35, 1.4, WHITE));
  const cap = group('gs-cap', shape('M99 32C96 12 112 2 128 5C144 8 151 18 148 28C134 22 114 23 99 32Z', '#8A4B2F') + shape('M99 32C114 22 134 21 148 28L150 32C134 27 116 28 101 37Z', '#5E2F1C')
    + shape('M146 27C158 26 166 31 165 36C156 37 150 35 144 31Z', '#5E2F1C') + circle(125, 5, 3.4, '#5E2F1C') + line('M125 6Q121 14 122 24', '#5E2F1C', 1.8));
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="-10 -10 190 170" class="mn-svg mn-gaston-svg" aria-hidden="true" focusable="false">'
    + oval(74, 153, 62, 6, INK, ' opacity=".16"') + leg(68, 'gs-leg-b') + leg(84, 'gs-leg-a') + body + wing + group('gs-head', neck + face + cap) + '</svg>';
}
