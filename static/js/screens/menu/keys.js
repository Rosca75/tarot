// Arrow keys between the plaques (and the small buttons of the corner), on top of Tab.
import { isDialogOpen } from '../../ui/dialog.js';

const STEPS = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] };

const box = (el) => el.getBoundingClientRect();

// Distance between two segments, 0 when they overlap.
const gap = (a0, a1, b0, b1) => Math.max(0, b0 - a1, a0 - b1);

/** Nearest element in the direction (dx, dy); one that faces `from` beats one that is aside. */
export function nearest(from, all, [dx, dy], rectOf = box) {
  const a = rectOf(from);
  let best = null;
  let bestCost = Infinity;
  for (const el of all) {
    if (el === from) continue;
    const b = rectOf(el);
    const shift = [(b.left + b.right - a.left - a.right) / 2, (b.top + b.bottom - a.top - a.bottom) / 2];
    const ahead = shift[0] * dx + shift[1] * dy;
    const aside = dx ? gap(a.top, a.bottom, b.top, b.bottom) : gap(a.left, a.right, b.left, b.right);
    const cost = ahead + aside * 3 + Math.abs(shift[0] * dy + shift[1] * dx) * 0.05;
    if (ahead > 4 && cost < bestCost) { best = el; bestCost = cost; }
  }
  return best;
}

/** Keydown handler: the first arrow focuses the first plaque, the next ones move around. */
export function arrowKeys(root, signs) {
  return (e) => {
    const step = STEPS[e.key];
    if (!step || e.altKey || e.ctrlKey || e.metaKey || isDialogOpen()) return;
    const now = document.activeElement;
    const all = [...root.querySelectorAll('.mn-nav button, .mn-tools button')];
    const next = all.includes(now) ? nearest(now, all, step) : signs[0];
    if (next) { e.preventDefault(); next.focus(); }
  };
}
