// The human's hand: a fan along the bottom edge. Cards are kept between two renders and slide
// to their new place, so one always sees where a card went.
import { h } from '../../ui/dom.js';
import { t } from '../../i18n/index.js';
import { animate } from '../../fx/anim.js';
import { cardEl, groupOf, nameOf } from './cards.js';
import { fan } from './layout.js';

const MARGIN = 14;

export function createHand({ onPick, layer }) {
  const el = h('div', { class: 'tb-hand', role: 'group', 'aria-label': t('table.hand') });
  const cards = new Map(); // id → element
  let order = [];
  let cardW = 100;
  let focused = null; // card that keeps the keyboard place
  let reasonBox = null;

  function place() {
    const spots = fan(order.map(groupOf), el.clientWidth - 2 * MARGIN, cardW);
    order.forEach((id, i) => {
      const { x, y, angle } = spots[i];
      cards.get(id).style.transform = `translate(${(x + MARGIN).toFixed(1)}px, ${y.toFixed(1)}px) rotate(${angle.toFixed(2)}deg)`;
    });
  }

  function make(id, faceDown) {
    const card = cardEl(id, { tag: 'button', faceDown, onClick: () => onPick(id) });
    card.addEventListener('focus', () => { focused = id; roving(); });
    cards.set(id, card);
    return card;
  }

  /** Only one card is a Tab stop; the arrows move among the others. */
  function roving() {
    const at = order.includes(focused) ? focused : order[0];
    for (const id of order) cards.get(id).tabIndex = id === at ? 0 : -1;
  }

  function dress(id, { legal, selected, suggested }) {
    const c = cards.get(id);
    const allowed = !legal || legal.has(id);
    c.classList.toggle('is-legal', Boolean(legal) && allowed);
    c.classList.toggle('is-blocked', !allowed);
    c.classList.toggle('is-selected', Boolean(selected?.has(id)));
    c.classList.toggle('is-suggested', Boolean(suggested?.has(id)));
    c.setAttribute('aria-label', allowed ? nameOf(id) : t('table.blocked', { card: nameOf(id) }));
    c.setAttribute('aria-disabled', String(!allowed));
  }

  /** cards: ids in display order; legal, selected, suggested: Sets (legal null = nothing to do now). */
  function render({ cards: ids, width, faceDown = false, ...look }) {
    if (width) cardW = width;
    hideReason();
    const wanted = new Set(ids);
    for (const [id, c] of cards) if (!wanted.has(id)) { c.remove(); cards.delete(id); }
    const held = el.contains(document.activeElement);
    order = [...ids];
    let before = null; // keep the DOM order equal to the visual one without moving nodes needlessly
    for (const id of ids) {
      const c = cards.get(id) || make(id, faceDown);
      if (before ? before.nextSibling !== c : el.firstChild !== c) el.insertBefore(c, before ? before.nextSibling : el.firstChild);
      before = c;
      dress(id, look);
    }
    el.classList.toggle('is-active', Boolean(look.legal));
    place();
    roving();
    if (held && !el.contains(document.activeElement)) focus();
  }

  function focus(id) {
    const target = id && order.includes(id) ? id : (order.includes(focused) ? focused : order[0]);
    cards.get(target)?.focus({ preventScroll: true });
  }

  /** Moves the keyboard place; returns false when the hand is empty. */
  function move(step) {
    if (!order.length) return false;
    const inside = el.contains(document.activeElement);
    const at = order.indexOf(focused);
    const next = inside && at >= 0 ? (at + step + order.length) % order.length : Math.max(0, at);
    focus(order[next]);
    return true;
  }

  /** Nothing to choose any more: the cards lie flat again. */
  function rest() {
    hideReason();
    el.classList.remove('is-active');
    for (const c of cards.values()) c.classList.remove('is-legal', 'is-blocked', 'is-selected', 'is-suggested');
  }

  function hideReason() { reasonBox?.remove(); reasonBox = null; }

  /** The card says no: a short shake and the reason just above it. */
  function refuse(id, message) {
    const c = cards.get(id);
    hideReason();
    if (!c) return;
    const rect = c.getBoundingClientRect();
    const inner = c.querySelector('.card-inner');
    animate(inner, [0, -6, 6, -4, 3, 0].map((x) => ({ transform: `translateX(${x}px)` })), { duration: 340, easing: 'ease-out' });
    const box = h('div', { class: 'tb-reason', role: 'alert' }, message);
    layer.append(box);
    const half = box.offsetWidth / 2;
    const at = rect.left + Math.min(rect.width / 2, 24);
    box.style.top = `${rect.top}px`;
    const left = Math.min(layer.clientWidth - half - 10, Math.max(half + 10, at));
    box.style.left = `${left}px`;
    box.style.setProperty('--tip', `${Math.max(-half + 18, Math.min(half - 18, at - left))}px`);
    reasonBox = box;
    animate(box, [{ opacity: 0 }, { opacity: 1 }], 160);
    setTimeout(() => { if (reasonBox === box) hideReason(); }, 4200);
  }

  return {
    el, render, move, focus, refuse, hideReason, rest,
    get: (id) => cards.get(id),
    ids: () => [...order],
    rect: (id) => cards.get(id)?.getBoundingClientRect() || el.getBoundingClientRect(),
    focusedCard: () => (el.contains(document.activeElement) ? focused : null),
  };
}
