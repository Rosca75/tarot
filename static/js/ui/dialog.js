// Modal dialogs: stacked, focus-trapped, Escape closes the top one, focus goes back afterwards.
import { h, trapFocus } from './dom.js';
import { t } from '../i18n/index.js';
import { animate } from '../fx/anim.js';
import { play } from '../fx/sound.js';

const stack = [];
let serial = 0;
// A double click that opens a dialog must not close it: its second press lands on the new backdrop.
const BACKDROP_GRACE = 500; // the longest double-click delay commonly set, in ms

export const isDialogOpen = () => stack.length > 0;
export const closeAllDialogs = () => { while (stack.length) stack[stack.length - 1].close(); };

/** Closes the top dialog if it may be dismissed. Returns true when a dialog took the key. */
export function escapeDialog() {
  const top = stack[stack.length - 1];
  if (!top) return false;
  if (top.dismissible) top.close();
  return true;
}

function onKey(e) {
  if (e.key !== 'Escape' || !stack.length) return;
  e.preventDefault();
  e.stopPropagation();
  escapeDialog();
}

function actionButton(action, close) {
  const variant = action.variant || 'secondary';
  return h('button', {
    type: 'button',
    class: ['btn', `btn-${variant}`],
    disabled: Boolean(action.disabled),
    autofocus: Boolean(action.autofocus),
    onClick: () => { play('select'); close(action.value); },
  }, action.label);
}

/** The veil behind a dialog. A click that starts and ends on it dismisses, once it is settled. */
function backdropFor(panel, dismiss) {
  const openedAt = performance.now();
  let armed = false;
  return h('div', {
    class: 'dialog-backdrop',
    onPointerdown: (e) => { armed = e.target === e.currentTarget && performance.now() - openedAt > BACKDROP_GRACE; },
    onClick: (e) => { if (armed && e.target === e.currentTarget) dismiss(); },
  }, panel);
}

/**
 * openDialog({title, content, actions:[{label, value, variant, autofocus}], dismissible, className, onClose})
 * -> { el, body, close(value), result: Promise<value> }. Escape or a backdrop click resolve undefined.
 */
export function openDialog({ title, content, actions = [], dismissible = true, className = '', onClose } = {}) {
  serial += 1;
  const titleId = `dialog-title-${serial}`;
  const body = h('div', { class: 'dialog-body' }, content);
  let resolve;
  let release = () => {};
  const result = new Promise((r) => { resolve = r; });
  const entry = { dismissible };
  const close = (value) => {
    const at = stack.indexOf(entry);
    if (at < 0) return;
    stack.splice(at, 1);
    if (!stack.length) document.removeEventListener('keydown', onKey, true);
    backdrop.remove();
    release();
    onClose?.(value);
    resolve(value);
  };
  const panel = h('div', {
    class: ['dialog', className], role: 'dialog', 'aria-modal': 'true', tabindex: '-1',
    'aria-labelledby': title ? titleId : null, 'aria-label': title ? null : t('common.confirm'),
  },
  title ? h('h2', { class: 'dialog-title', id: titleId }, title) : null,
  body,
  actions.length ? h('div', { class: 'dialog-actions' }, actions.map((a) => actionButton(a, close))) : null);
  const backdrop = backdropFor(panel, () => { if (entry.dismissible) close(); });
  if (!stack.length) document.addEventListener('keydown', onKey, true);
  entry.close = close;
  stack.push(entry);
  document.body.append(backdrop);
  release = trapFocus(panel, { initial: panel.querySelector('[autofocus]') || undefined });
  animate(panel, [{ opacity: 0, transform: 'translateY(16px) scale(.96)' }, { opacity: 1, transform: 'none' }], 220);
  return { el: panel, body, close, result };
}

/** Yes/no question; resolves true only when the confirm button is pressed. */
export function confirm({ title, message, confirmLabel, cancelLabel, danger = false } = {}) {
  return openDialog({
    title,
    content: message ? h('p', null, message) : null,
    actions: [
      { label: cancelLabel || t('common.cancel'), value: false, variant: 'ghost', autofocus: danger },
      { label: confirmLabel || t('common.confirm'), value: true, variant: danger ? 'danger' : 'primary', autofocus: !danger },
    ],
  }).result.then(Boolean);
}
