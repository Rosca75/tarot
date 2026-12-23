// The terrace, in front of the café: the round table, the wicker chairs, coffee and croissant.
import { rect, path, line, circle, oval, group, times, layerSvg, streetLamp } from './kit.js';

/** Woven bistro chair seen from the front; its feet stand on y = 0, about 104 wide and 230 high. */
export function chair(P, weave = P.wood) {
  const cane = P.evening ? P.brass : '#C98A4B';
  const back = 'M-40-104V-168C-40-212-24-226 0-226S40-212 40-168V-104Z';
  return path('M-46 0L-42-104H-32L-36 0ZM46 0L42-104H32L36 0Z', P.brickDark) +
    path(back, P.cloth) +
    times(9, (r) => times(8, (c) => {
      const [x, y] = [-36 + c * 9, -212 + r * 11.6];
      const reach = r === 0 ? 16 : r === 1 ? 28 : r === 2 ? 35 : 40;
      return (r + c) % 2 || Math.abs(x + 4.5) > reach ? '' : rect(x + 0.6, y, 7.8, 10, weave, 2);
    })) +
    line('M-42-102V-168C-42-214-25-229 0-229S42-214 42-168V-102', cane, 6.5) + line('M-45-112V-168C-45-216-27-232 0-232', P.cloth, 1.6, 'opacity=".5"') +
    rect(-46, -110, 92, 13, cane, 5) + rect(-46, -101, 92, 5, P.brickDark, 2.5) + rect(-38, -48, 76, 5, P.brickDark, 2);
}

const croissant = (x, y, s) => group(`translate(${x} ${y}) scale(${s})`,
  path('M-24 9C-27-9-11-20 2-20S29-10 25 8C21 13 16 9 14 5C8-2-8-2-12 5C-15 10-20 13-24 9Z', '#D9822B'),
  path('M-22 2C-20-9-8-18 2-18S23-10 23 0C16-9 8-12 1-12S-14-8-22 2Z', '#F6B95C'),
  line('M-13-14L-9-1M-2-19L-2-3M10-17L8-2M19-9L15 2', '#A85C1C', 2.4));

const saucer = (x, y, rx, P) => oval(x, y + 3.6, rx, rx * 0.24, P.marbleShade) + oval(x, y, rx, rx * 0.24, '#FFFFFF') + oval(x, y - 0.6, rx * 0.72, rx * 0.15, P.marbleShade);

const coffee = (x, y) => path(`M${x - 25} ${y - 34}H${x + 25}C${x + 25} ${y - 12} ${x + 15} ${y} ${x} ${y}S${x - 25} ${y - 12} ${x - 25} ${y - 34}Z`, '#17408B') +
  path(`M${x + 9} ${y - 34}H${x + 25}C${x + 25} ${y - 12} ${x + 15} ${y} ${x} ${y}C${x + 9} ${y - 6} ${x + 10} ${y - 18} ${x + 9} ${y - 34}Z`, '#0F2C62') + line(`M${x + 24} ${y - 28}C${x + 40} ${y - 31} ${x + 38} ${y - 10} ${x + 19} ${y - 10}`, '#17408B', 5.4) +
  oval(x, y - 34, 25, 6.4, '#F4F8FA') + oval(x, y - 33.4, 21.4, 4.8, '#5B3320') + oval(x - 4, y - 34.2, 11, 2.2, '#A8693C') + path(`M${x - 17} ${y - 24}C${x - 15} ${y - 13} ${x - 10} ${y - 7} ${x - 6} ${y - 5}`, 'none', 'stroke="#5C86D0" stroke-width="3" stroke-linecap="round"');

/** The table and what stands on it: 700 × 330 units; the marble's centre is at (350, 60). */
export function tableSvg(P) {
  const top = oval(350, 71, 338, 58, P.iron) + oval(350, 67, 338, 58, P.brass) + oval(350, 60, 338, 57, P.marbleShade) + oval(350, 58, 330, 53, P.marble);
  const veins = line('M58 50C128 34 150 62 226 52S330 18 402 30M430 98C488 84 514 100 590 78M150 92C190 80 220 98 262 92M520 26C556 34 590 30 628 46', P.marbleShade, 2.2, 'opacity=".75"');
  const foot = path('M318 116H382L372 262H328Z', P.iron) + path('M318 116H338L342 262H328Z', P.ironLight) + path('M238 326C246 292 296 276 350 276S454 292 462 326H436C426 304 394 296 350 296S274 304 264 326Z', P.iron) + oval(350, 262, 34, 9, P.ironLight);
  return layerSvg([0, 0, 700, 330], oval(350, 322, 230, 16, 'rgba(16,26,48,.2)') + foot + top + veins +
    oval(486, 66, 48, 9, 'rgba(16,26,48,.14)') + saucer(478, 62, 42, P) + coffee(478, 59) + rect(500, 58, 26, 3.2, '#A7B6BF', 1.6) +
    oval(584, 80, 44, 8, 'rgba(16,26,48,.12)') + saucer(576, 76, 40, P) + croissant(576, 70, 1.05) + times(3, (i) => circle(532 + i * 13, 92 - (i % 2) * 4, 1.8, '#D9822B')));
}

/** Two chairs behind the table and the lamp on the kerb: 900 × 700, drawn from (-60, 100). */
export function furnitureSvg(P) {
  return layerSvg([-60, 100, 900, 700], streetLamp(28, 762, 590, P) + group('translate(92 768)', chair(P)) + group('translate(684 768)', chair(P, P.awning)));
}

/** Three curls of steam, animated by the scheduler. */
export const steamSvg = () => layerSvg([0, 0, 40, 60], line('M10 56C3 44 17 36 10 24S14 8 11 4M22 56C15 44 29 36 22 24S26 8 23 4M34 56C27 46 39 40 33 30', '#FFFFFF', 3.6));
