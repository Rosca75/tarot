// Short messages at the bottom of the window, announced to screen readers (aria-live).
import { h } from './dom.js';
import { animate } from '../fx/anim.js';

const MAX = 3;

function region() {
  let box = document.getElementById('toasts');
  if (!box) {
    box = h('div', { id: 'toasts', class: 'toasts', role: 'status', 'aria-live': 'polite' });
    document.body.append(box);
  }
  return box;
}

/** toast(message, {tone:'info'|'error'|'success', duration}) -> dismiss(). */
export function toast(message, { tone = 'info', duration = 3600 } = {}) {
  const box = region();
  // The same message again restarts its timer instead of piling up.
  for (const old of [...box.children]) if (old.textContent === message) old.remove();
  const el = h('div', { class: ['toast', `toast-${tone}`] }, message);
  box.append(el);
  while (box.children.length > MAX) box.firstElementChild.remove();
  animate(el, [{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }], 220);
  const dismiss = () => {
    if (!el.isConnected) return;
    animate(el, [{ opacity: 1 }, { opacity: 0 }], { duration: 220, fill: 'forwards' }).then(() => el.remove());
  };
  setTimeout(dismiss, duration);
  el.addEventListener('click', dismiss);
  return dismiss;
}

export const clearToasts = () => region().replaceChildren();
