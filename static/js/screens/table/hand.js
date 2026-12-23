// The human's hand: a fan along the bottom edge. Cards are kept between two renders and slide
// to their new place, so one always sees where a card went.
import { h } from '../../ui/dom.js';
import { t } from '../../i18n/index.js';
import { animate, stagger } from '../../fx/anim.js';
import { cardEl, groupOf, nameOf } from './cards.js';
import { fan } from './layout.js';

const MARGIN = 14;

export function createHand({ onPick }) {
  const el = h('div', { class: 'tb-hand', role: 'group', 'aria-label': t('table.hand') });
  const cards = new Map(); // id → element
  let order = [];
  let cardW = 100;
  let focused = null; // card that keeps the keyboard place

  /** Moves every card to its place in the fan. The new ones appear there at once: sliding in from
   *  the left edge would add up with the flight that brings them (dog, card taken back). */
  function place(fresh) {
    for (const c of fresh) c.style.transition = 'none';
    const spots = fan(order.map(groupOf), el.clientWidth - 2 * MARGIN, cardW);
    order.forEach((id, i) => {
      const { x, y, angle } = spots[i];
      cards.get(id).style.transform = `translate(${(x + MARGIN).toFixed(1)}px, ${y.toFixed(1)}px) rotate(${angle.toFixed(2)}deg)`;
    });
    if (!fresh.length) return;
    el.getBoundingClientRect(); // takes the places into account before transitions come back
    for (const c of fresh) c.style.transition = '';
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

  /** The card that takes the place of the focused one, so that the keyboard does not start again. */
  function neighbour(wanted) {
    const at = order.indexOf(focused);
    return order.slice(at + 1).find((id) => wanted.has(id)) || order.slice(0, Math.max(at, 0)).reverse().find((id) => wanted.has(id)) || null;
  }

  /** cards: ids in display order; legal, selected, suggested: Sets (legal null = nothing to do now). */
  function render({ cards: ids, width, faceDown = false, ...look }) {
    if (width) cardW = width;
    const wanted = new Set(ids);
    const held = el.contains(document.activeElement); // before the focused card may leave
    if (focused && !wanted.has(focused)) focused = neighbour(wanted);
    for (const [id, c] of cards) if (!wanted.has(id)) { c.remove(); cards.delete(id); }
    const fresh = ids.filter((id) => !cards.has(id));
    order = [...ids];
    let before = null; // keep the DOM order equal to the visual one without moving nodes needlessly
    for (const id of ids) {
      const c = cards.get(id) || make(id, faceDown);
      if (before ? before.nextSibling !== c : el.firstChild !== c) el.insertBefore(c, before ? before.nextSibling : el.firstChild);
      before = c;
      dress(id, look);
    }
    el.classList.toggle('is-active', Boolean(look.legal));
    place(fresh.map((id) => cards.get(id)));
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

  /** Nothing to choose any more: the cards lie flat again, except the one just played (`up`). */
  function rest(up) {
    el.classList.remove('is-active');
    for (const [id, c] of cards) {
      c.classList.remove('is-legal', 'is-blocked', 'is-selected', 'is-suggested');
      c.classList.toggle('is-selected', id === up);
    }
  }

  /** The card says no with a short shake, and the ones that may be played give a little hop. */
  function refuse(id) {
    const inner = (c) => c.querySelector('.card-inner');
    const no = cards.get(id);
    if (no) animate(inner(no), [0, -6, 6, -4, 3, 0].map((x) => ({ transform: `translateX(${x}px)` })), { duration: 340, easing: 'ease-out' });
    const yes = order.map((x) => cards.get(x)).filter((c) => c.classList.contains('is-legal'));
    if (yes.length < order.length) stagger(yes.map(inner), [{ transform: 'none' }, { transform: 'translateY(-9%)' }, { transform: 'none' }], { step: 28, duration: 320 });
  }

  return {
    el, render, move, focus, refuse, rest,
    get: (id) => cards.get(id),
    ids: () => [...order],
    rect: (id) => cards.get(id)?.getBoundingClientRect() || el.getBoundingClientRect(),
    focusedCard: () => (el.contains(document.activeElement) ? focused : null),
  };
}
