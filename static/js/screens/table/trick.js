// The trick on the table: one card in front of each player, the winning one lifted, and a
// small enamel "1" (a Paris house number) on the card that was led.
import { h } from '../../ui/dom.js';
import { t } from '../../i18n/index.js';
import { cardEl, nameOf } from './cards.js';
import { SPOTS } from './layout.js';

export function createTrick() {
  const el = h('div', { class: 'tb-trick', role: 'group' });
  const shown = new Map(); // seat → element

  /** Puts a card at the place of a seat and returns its element. */
  function add(seat, card, players, led = false) {
    const old = shown.get(seat);
    if (old?.dataset.card === card) return old;
    old?.remove();
    const [x, y, tilt] = SPOTS[players][seat];
    const c = cardEl(card, {
      states: Math.abs(x) > 1 ? 'is-outer' : '', style: { '--x': String(x), '--y': String(y), '--tilt': `${tilt}deg` },
      ...(led ? { 'aria-label': `${nameOf(card)}, ${t('table.last.leader')}` } : {}),
    });
    if (led) c.append(h('span', { class: 'tb-led num', title: t('table.last.leader') }, '1'));
    shown.set(seat, c);
    el.append(c);
    return c;
  }

  /** The seat whose card wins for now; -1 for none. */
  function mark(winning) {
    for (const [seat, c] of shown) c.classList.toggle('is-winning', seat === winning && shown.size > 1);
  }

  function clear() {
    for (const c of shown.values()) c.remove();
    shown.clear();
  }

  function render(view, label) {
    el.setAttribute('aria-label', label);
    const seats = new Set(view.trick.plays.map((p) => p.seat));
    for (const [seat, c] of shown) if (!seats.has(seat)) { c.remove(); shown.delete(seat); }
    for (const p of view.trick.plays) add(p.seat, p.card, view.config.players, p.seat === view.trick.leader);
    mark(view.trick.winning);
  }

  return { el, add, mark, clear, render, get: (seat) => shown.get(seat), all: () => [...shown.values()] };
}
