// The 91 points of the deck as one bar: the attack fills it from the left, the defence from
// the right, and a flag marks what the attack needs. Used live by the coach and in the result.
import { h } from '../../ui/dom.js';
import { t, formatHalf } from '../../i18n/index.js';
import { duration, reducedMotion } from '../../fx/anim.js';

const ALL = 182; // half-points in the deck
const percent = (half) => `${Math.min(100, Math.max(0, (half / ALL) * 100))}%`;

/** Counts from one number to another; ends on the exact value whatever happens. */
export function countUp(el, to, { from = 0, ms = 900, format = String, scope } = {}) {
  const total = duration(ms);
  el.textContent = format(to);
  if (reducedMotion() || total < 30 || scope?.cancelled) return Promise.resolve();
  return new Promise((resolve) => {
    const start = performance.now();
    let frame = 0;
    let off = () => {}; // the scope lasts for the whole match: it must not keep every panel alive
    const end = () => { cancelAnimationFrame(frame); clearTimeout(guard); off(); el.textContent = format(to); resolve(); };
    const guard = setTimeout(end, total + 400);
    const step = (now) => {
      const at = Math.min(1, (now - start) / total);
      if (at >= 1) { end(); return; }
      el.textContent = format(Math.round(from + (to - from) * (1 - (1 - at) ** 3)));
      frame = requestAnimationFrame(step);
    };
    if (scope) off = scope.onCancel(end);
    frame = requestAnimationFrame(step);
  });
}

export function createScale() {
  const attack = h('span', { class: 'tb-scale-attack' });
  const defence = h('span', { class: 'tb-scale-defence' });
  const flagText = h('span', { class: 'tb-scale-need num' });
  const flag = h('span', { class: 'tb-scale-flag' }, flagText);
  const el = h('div', { class: 'tb-scale', role: 'img' }, h('div', { class: 'tb-scale-track' }, attack, defence), flag);

  function set({ attackPoints, defencePoints, target }) {
    attack.style.width = percent(attackPoints);
    defence.style.width = percent(defencePoints);
    flag.style.left = percent(target);
    flagText.textContent = formatHalf(target);
    el.classList.toggle('is-reached', attackPoints >= target);
    el.setAttribute('aria-label', t('table.scale', { attack: formatHalf(attackPoints), defence: formatHalf(defencePoints), target: formatHalf(target) }));
  }
  return { el, set };
}
