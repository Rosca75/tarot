// Tiny DOM helpers: h() builds elements, on()/createCleanup() collect listeners to undo,
// trapFocus() keeps the keyboard inside a modal.

const SVG_NS = 'http://www.w3.org/2000/svg';

function setProp(el, key, value) {
  if (value === undefined || value === null) return;
  if (key === 'class' || key === 'className') el.setAttribute('class', [].concat(value).filter(Boolean).join(' '));
  else if (key === 'style' && typeof value === 'object') {
    for (const [k, v] of Object.entries(value)) {
      if (k.startsWith('--')) el.style.setProperty(k, v); else el.style[k] = v;
    }
  } else if (key === 'dataset') Object.assign(el.dataset, value);
  else if (key === 'ref') value(el);
  else if (key === 'html') el.innerHTML = value; // trusted markup only (our own SVG strings)
  else if (key === 'text') el.textContent = value;
  else if (key.startsWith('on') && typeof value === 'function') el.addEventListener(key.slice(2).toLowerCase(), value);
  else if (typeof value === 'boolean' && !key.startsWith('aria-')) el.toggleAttribute(key, value);
  else el.setAttribute(key, String(value));
}

/**
 * h('button', { class: 'btn', onClick: fn }, 'Label', child, [more]).
 * "svg" and "svg:path" style tags create SVG elements. null/false children are skipped.
 */
export function h(tag, props, ...children) {
  const isSvg = tag === 'svg' || tag.startsWith('svg:');
  const el = isSvg ? document.createElementNS(SVG_NS, tag.replace('svg:', '')) : document.createElement(tag);
  let rest = children;
  const isProps = props && typeof props === 'object' && !Array.isArray(props) && !props.nodeType;
  if (isProps) for (const [key, value] of Object.entries(props)) setProp(el, key, value);
  else rest = [props, ...children];
  for (const child of rest.flat(Infinity)) {
    if (child === null || child === undefined || child === false || child === true) continue;
    el.append(child.nodeType ? child : String(child));
  }
  return el;
}

export function clear(el) {
  el.replaceChildren();
  return el;
}

/** addEventListener that returns its own removal function. */
export function on(target, type, handler, options) {
  target.addEventListener(type, handler, options);
  return () => target.removeEventListener(type, handler, options);
}

/** Collects undo functions; a screen calls run() in unmount(). */
export function createCleanup() {
  const undo = [];
  return {
    add(fn) { undo.push(fn); return fn; },
    on(target, type, handler, options) { return this.add(on(target, type, handler, options)); },
    run() {
      for (const fn of undo.splice(0).reverse()) {
        try { fn(); } catch (err) { console.error('cleanup', err); }
      }
    },
  };
}

export const FOCUSABLE = 'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/** Tab and Shift+Tab cycle inside el. Returns release(), which also restores the previous focus. */
export function trapFocus(el, { initial } = {}) {
  const previous = document.activeElement;
  const items = () => [...el.querySelectorAll(FOCUSABLE)].filter((n) => n.getClientRects().length);
  const off = on(el, 'keydown', (e) => {
    if (e.key !== 'Tab') return;
    const list = items();
    if (!list.length) { e.preventDefault(); return; }
    const first = list[0];
    const last = list[list.length - 1];
    const inside = list.includes(document.activeElement);
    if (e.shiftKey && (!inside || document.activeElement === first)) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && (!inside || document.activeElement === last)) { e.preventDefault(); first.focus(); }
  });
  (initial || items()[0] || el).focus?.();
  return () => {
    off();
    if (previous?.isConnected) previous.focus?.();
  };
}
export const focusTrap = trapFocus;
