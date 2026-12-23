// Beak of the two birds: it opens when happy and droops when sad.
import { INK, shape, line, group } from './parts.js';

export function beak(mood, { x = 60, y, w, h, top, low }) {
  const upper = (tipX, tipY) =>
    shape(`M${x - w} ${y} Q${x} ${y - 7} ${x + w} ${y} Q${x + w * 0.45} ${y + h * 0.45} ${tipX} ${tipY} Q${x - w * 0.45} ${y + h * 0.45} ${x - w} ${y}Z`, top,
      ` stroke="${INK}" stroke-width="1.5" stroke-linejoin="round"`);
  if (mood === 'happy') {
    return group('ch-beak',
      shape(`M${x - w - 1} ${y + 1} Q${x} ${y + 6} ${x + w + 1} ${y + 1} Q${x + w * 0.8} ${y + h + 7} ${x} ${y + h + 8} Q${x - w * 0.8} ${y + h + 7} ${x - w - 1} ${y + 1}Z`, '#5A1726',
        ` stroke="${INK}" stroke-width="1.5"`)
      + shape(`M${x - w * 0.55} ${y + h + 4} Q${x} ${y + h - 5} ${x + w * 0.55} ${y + h + 4} Q${x} ${y + h + 9} ${x - w * 0.55} ${y + h + 4}Z`, '#F2788A')
      + upper(x, y + h * 0.62));
  }
  if (mood === 'sad') {
    return group('ch-beak', upper(x, y + h + 3)
      + line(`M${x - w - 2} ${y + h * 0.75} Q${x - w} ${y + h * 0.3} ${x - w * 0.4} ${y + h * 0.4} M${x + w + 2} ${y + h * 0.75} Q${x + w} ${y + h * 0.3} ${x + w * 0.4} ${y + h * 0.4}`, INK, 2.4));
  }
  const tip = mood === 'thinking' ? x + w * 0.55 : x;
  const under = shape(`M${x - w * 0.55} ${y + h * 0.45} Q${x} ${y + h + 7} ${x + w * 0.55} ${y + h * 0.45}Z`, low,
    ` stroke="${INK}" stroke-width="1.5"`);
  return group('ch-beak', under + upper(tip, y + h * 0.86));
}
