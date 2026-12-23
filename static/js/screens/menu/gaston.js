// The pigeon's repertoire: pecking, strolling across the street, flying off in a huff.
import { h } from '../../ui/dom.js';
import { animate, wait, reducedMotion } from '../../fx/anim.js';

const part = (el, name) => el.querySelector(`.gs-${name}`);
const spin = (node, angles, opts) => animate(node, angles.map((a) => ({ transform: `rotate(${a}deg)` })), { easing: 'ease-in-out', ...opts });

export const peck = (el, scope) => spin(part(el, 'head'), [0, 46, 30, 48, 30, 46, 0], { duration: 1500, scope });

/** Legs and head while he covers ground. */
function walking(el, ms, scope) {
  const steps = Math.max(1, Math.round(ms / 420));
  const loop = { duration: 420, iterations: steps, scope };
  spin(part(el, 'leg-a'), [22, -22, 22], loop);
  spin(part(el, 'leg-b'), [-22, 22, -22], loop);
  animate(part(el, 'head'), [{ transform: 'none' }, { transform: 'translateX(7px)' }, { transform: 'none' }], loop);
}

const move = (el, from, to, ms, scope, easing = 'linear') =>
  animate(el, [{ transform: from }, { transform: to }], { duration: ms, easing, fill: 'forwards', scope });

/** Comes back on foot from behind the wall. */
async function comeBack(el, scope) {
  walking(el, 2300, scope);
  await move(el, 'translateX(-150%)', 'none', 2300, scope, 'ease-out');
}

/** Crosses the street to the right, then comes back from the left. */
export async function stroll(el, scope) {
  const across = innerWidth;
  const ms = Math.min(11000, 5200 + across * 2.2);
  walking(el, ms, scope);
  await move(el, 'none', `translateX(${across}px)`, ms, scope, 'cubic-bezier(.3,.1,.7,.9)');
  if (await wait(1400, scope)) await comeBack(el, scope);
}

function feathers(el, scope) {
  const box = el.parentElement;
  for (let i = 0; i < 6; i += 1) {
    const f = h('span', { class: 'mn-feather', style: { '--i': i } });
    box.append(f);
    const side = (i - 2.5) * 34;
    animate(f, [
      { transform: 'translate(0, 0) rotate(0)', opacity: 1 },
      { transform: `translate(${side}%, -${160 + (i % 3) * 60}%) rotate(${side * 3}deg)`, opacity: 1, offset: 0.35, easing: 'ease-in-out' },
      { transform: `translate(${side * 4.5}%, 60%) rotate(${side * 7}deg)`, opacity: 0 },
    ], { duration: 1700 + i * 90, easing: 'ease-out', scope }).then(() => f.remove());
  }
}

/** Startled: he shoots up out of the window, his cap follows a moment later. */
export async function flyAway(el, scope) {
  if (reducedMotion()) return;
  feathers(el, scope);
  const cap = part(el, 'cap');
  spin(part(el, 'wing'), [0, -70, 25, -70, 25, -70, 25, -70, 0], { duration: 1200, easing: 'linear', scope });
  spin(part(el, 'leg-a'), [0, 55, 55, 55], { duration: 1300, scope });
  spin(part(el, 'leg-b'), [0, 48, 48, 48], { duration: 1300, scope });
  animate(cap, [{ transform: 'none' }, { transform: 'translate(-10px, 30px) rotate(-14deg)', offset: 0.3 }, { transform: 'translate(-46px, 210px) rotate(-200deg)' }], { duration: 1300, easing: 'ease-in', scope });
  await animate(el, [
    { transform: 'none' },
    { transform: 'translate(6%, -30%) rotate(-12deg)', offset: 0.14, easing: 'ease-in' },
    { transform: `translate(${innerWidth * 0.34}px, -${innerHeight * 1.2}px) rotate(-24deg)` },
  ], { duration: 1500, easing: 'ease-out', fill: 'forwards', scope });
  if (await wait(1500, scope)) await comeBack(el, scope);
}
