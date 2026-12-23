// The four coffees that stand for the four levels: the stronger the coffee, the stronger
// the opponents. Also a small cup seen from above for the table picture.
import { path, line, circle, oval, group, times } from '../../cards/trumps-kit.js';

const INK = '#1B2A4A';

const bean = (x, y, on) => group(`translate(${x} ${y}) rotate(-28)`,
  oval(0, 0, 5.6, 3.9, on ? '#6B3E26' : '#C6D1D8') + line('M-4.6 .6C-1.6-1.8 1.6 1.8 4.6-.6', on ? '#C98A4B' : '#EDF2F4', 1.2));

const wisp = (d, w = 2.4) => line(d, '#A7B6BF', w, 'opacity=".9"');

/** Cup of outer radius r and height h, standing on y = 78 in its saucer. */
function cup({ r, h, body, shade, band = '', coffee, foam = '', handle = body, rim = '#FFFFFF' }) {
  const [cx, base] = [60, 76];
  const top = base - h;
  const e = r * 0.27;
  const side = (k) => `M${cx - r * k} ${top}C${cx - r * k} ${base - h * 0.28} ${cx - r * 0.5 * k} ${base} ${cx} ${base}`;
  return oval(cx, 80, r * 1.72, r * 0.42, 'rgba(27,42,74,.14)') + oval(cx, 77.6, r * 1.66, r * 0.38, '#B9C6CE') + oval(cx, 75.6, r * 1.66, r * 0.38, '#FFFFFF') + oval(cx, 75.4, r * 1.1, r * 0.22, '#DDE5E9') +
    line(`M${cx + r * 0.86} ${top + h * 0.24}C${cx + r * 1.62} ${top + h * 0.1} ${cx + r * 1.5} ${top + h * 0.78} ${cx + r * 0.62} ${top + h * 0.74}`, handle, r * 0.2) +
    path(`${side(1)}C${cx + r * 0.5} ${base} ${cx + r} ${base - h * 0.28} ${cx + r} ${top}Z`, body) +
    path(`M${cx + r * 0.36} ${top}H${cx + r}C${cx + r} ${base - h * 0.28} ${cx + r * 0.5} ${base} ${cx} ${base}C${cx + r * 0.4} ${base - h * 0.2} ${cx + r * 0.4} ${top + h * 0.4} ${cx + r * 0.36} ${top}Z`, shade) + band +
    oval(cx, top, r, e, rim) + oval(cx, top + e * 0.12, r * 0.88, e * 0.78, coffee) + foam;
}

const DRAW = {
  // a small cup, a dab of milk foam in the middle
  1: () => cup({ r: 23, h: 33, body: '#FFFFFF', shade: '#DDE5E9', coffee: '#8A5431',
    band: path('M38.6 58C41 66 45 71 50 74H70C75 71 79 66 81.4 58Z', '#2E8A62') + path('M70 58H81.400C79 66 75 71 70 74H64C67 69 69 64 70 58Z', '#1F6B4A'),
    foam: oval(60, 43.6, 11, 2.9, '#FFF3DC') + oval(57, 43, 4.4, 1.2, '#FFFFFF') }) + wisp('M60 34C56 29 64 25 60 19'),
  // the big breakfast cup, foam up to the edge with a heart drawn in it
  2: () => cup({ r: 34, h: 38, body: '#FFFFFF', shade: '#DDE5E9', coffee: '#C98F5C',
    band: line('M28.6 50C31 53 89 53 91.4 50', '#17408B', 3) + line('M31 56C34 59 86 59 89 56', '#17408B', 1.4),
    foam: oval(60, 39, 25, 5.6, '#F6DDB8') + path('M60 43.600C52 41.6 48 38.6 51 36.800C54 35 58.6 36 60 37.800C61.4 36 66 35 69 36.800C72 38.6 68 41.6 60 43.600Z', '#A8693C') }) + wisp('M50 28C46 23 54 19 50 13') + wisp('M70 28C66 23 74 19 70 13'),
  // enamel blue, dark with its hazel cream
  3: () => cup({ r: 24, h: 32, body: '#2A5AB0', shade: '#17408B', coffee: '#4A2716',
    band: line('M41 52C41.6 59 44 65 48 69', '#7FA3DE', 2.6), foam: oval(58, 44.6, 14, 2.8, '#A8693C') + oval(62, 44.8, 9, 1.8, '#4A2716') }) + wisp('M53 34C49 28 57 23 53 16', 2.8) + wisp('M67 34C63 28 71 23 67 16', 2.8),
  // tiny, black, gold-rimmed, and smoking like a locomotive
  4: () => cup({ r: 18, h: 26, body: '#2B3B60', shade: INK, coffee: '#1F0F0A', rim: '#FFC53D',
    band: line('M45 56C45.6 61.6 48 66 51 69', '#6E7FA8', 2.2) + path('M60 57L63.4 62.500L60 68L56.6 62.500Z', '#FFC53D'), foam: oval(57, 50.4, 6, 1.2, '#5B3320') }) +
    wisp('M48 42C42 35 54 29 48 20S52 10 48 4', 3) + wisp('M60 42C54 34 66 28 60 18S64 8 60 1', 3.6) + wisp('M72 42C66 35 78 29 72 20S76 10 72 4', 3),
};

/** Picture of a level, with 1 to 4 coffee beans under the cup. viewBox 120 × 108. */
export function cupSvg(level) {
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 108" class="su-cup" aria-hidden="true" focusable="false">'
    + DRAW[level]() + times(4, (i) => bean(36 + i * 16, 101, i < level)) + '</svg>';
}

// Seen from above: radius of the cup, china, coffee and foam of each level.
const ABOVE = {
  1: [13, '#FFFFFF', '#8A5431', '#FFF3DC'], 2: [17, '#FFFFFF', '#E9C594', '#A8693C'],
  3: [13, '#2A5AB0', '#4A2716', '#A8693C'], 4: [10, '#2B3B60', '#1F0F0A', '#5B3320'],
};

/** Cup in its saucer seen from above, centred on (x, y). */
export function cupAbove(level, x, y, turn = 0) {
  const [r, china, coffee, foam] = ABOVE[level];
  return group(`translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${turn})`,
    circle(1.5, 2.5, r + 9, 'rgba(27,42,74,.16)') + circle(0, 0, r + 9, '#FFFFFF') + circle(0, 0, r + 5, '#E3EAEE') +
    line(`M${r - 2} 0H${r + 8}`, china === '#FFFFFF' ? '#C6D1D8' : china, 5.4) + circle(0, 0, r, china === '#FFFFFF' ? '#F4F8FA' : china) + circle(0, 0, r * 0.8, coffee) + circle(-r * 0.14, 0, r * 0.32, foam));
}
