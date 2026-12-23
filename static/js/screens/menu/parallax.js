// Light parallax: the layers slide a few pixels with the pointer. One requestAnimationFrame
// loop that stops as soon as everything is at rest, transforms only.
import { on } from '../../ui/dom.js';
import { reducedMotion } from '../../fx/anim.js';

const DEPTH = { far: 9, cafe: 4, terrace: -4, street: -7, hand: -13 };

/** Returns stop(). */
export function startParallax(root, layers) {
  if (reducedMotion()) return () => {};
  const target = [0, 0];
  const now = [0, 0];
  let frame = 0;
  const step = () => {
    let rest = true;
    for (const i of [0, 1]) {
      const gap = target[i] - now[i];
      now[i] += Math.abs(gap) < 0.002 ? gap : gap * 0.09;
      if (gap) rest = false;
    }
    for (const [name, el] of Object.entries(layers)) {
      el.style.transform = `translate3d(${(now[0] * DEPTH[name]).toFixed(2)}px, ${(now[1] * DEPTH[name] * 0.45).toFixed(2)}px, 0)`;
    }
    frame = rest ? 0 : requestAnimationFrame(step);
  };
  const aim = (x, y) => {
    target[0] = x;
    target[1] = y;
    if (!frame) frame = requestAnimationFrame(step);
  };
  const offs = [
    on(root, 'pointermove', (e) => { if (e.pointerType !== 'touch') aim((e.clientX / innerWidth) * 2 - 1, (e.clientY / innerHeight) * 2 - 1); }),
    on(root, 'pointerleave', () => aim(0, 0)),
  ];
  return () => { cancelAnimationFrame(frame); offs.forEach((off) => off()); };
}
