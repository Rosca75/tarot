// The discard: cards clicked in the hand go to the empty places, a click there takes them back.
import { h } from '../../ui/dom.js';
import { t, tn, formatHalf } from '../../i18n/index.js';
import { animate, flyFrom } from '../../fx/anim.js';
import { play } from '../../fx/sound.js';
import { cardEl, halfPoints, isOudler, isTrump, nameOf, rankOf } from './cards.js';

/** Why a card cannot be put aside, in one short sentence. Go has already decided it. */
function whyNot(id) {
  if (isOudler(id)) return t('table.refuse.oudler');
  if (isTrump(id)) return t('table.refuse.discardTrump');
  return rankOf(id) === 14 ? t('table.refuse.king') : t('error.badDiscardCount');
}

export function createDiscard(view, { act, hand, redraw, refuse }) {
  const { count, allowed } = view.discard;
  const free = new Set(allowed);
  let picks = [];
  let slam = false;
  const slots = h('div', { class: 'tb-slots', style: { '--n': String(count) } });
  const total = h('p', { class: 'tb-discard-total' });
  const box = h('input', { type: 'checkbox', onChange: (e) => { play('tick'); slam = e.target.checked; } });
  const done = h('button', { type: 'button', class: 'btn btn-primary tb-discard-go', onClick: () => act('discard', [...picks], slam) }, t('table.discard.confirm'));

  function draw(incoming, from) {
    slots.replaceChildren(...Array.from({ length: count }, (_, i) => {
      const id = picks[i];
      return h('div', { class: 'tb-slot' }, id ? cardEl(id, {
        tag: 'button', title: t('table.discard.back', { card: nameOf(id) }), 'aria-label': t('table.discard.back', { card: nameOf(id) }), onClick: () => take(id),
      }) : null);
    }));
    const missing = count - picks.length;
    done.disabled = missing > 0;
    done.textContent = missing ? tn('table.discard.missing', missing) : t('table.discard.confirm');
    total.textContent = t('table.discard.points', { points: formatHalf(picks.reduce((sum, id) => sum + halfPoints(id), 0)) });
    if (incoming) flyFrom(slots.querySelector(`[data-card="${incoming}"]`), from, { duration: 240 });
  }

  function take(id) {
    const from = slots.querySelector(`[data-card="${id}"]`)?.getBoundingClientRect();
    picks = picks.filter((c) => c !== id);
    play('play');
    draw();
    redraw();
    if (from) flyFrom(hand.get(id)?.firstChild, from, { duration: 240 });
  }

  /** A click on a card of the hand. */
  function pick(id) {
    if (!free.has(id)) { refuse(id, whyNot(id)); return; }
    if (picks.length >= count) {
      refuse(id, t('table.discard.full'));
      animate(done, [{ scale: '1' }, { scale: '1.09' }, { scale: '1' }, { scale: '1.09' }, { scale: '1' }], 620); // what to do next
      return;
    }
    const from = hand.rect(id);
    picks.push(id);
    play('play');
    draw(id, from);
    redraw();
    if (picks.length === count) done.focus({ preventScroll: true });
  }

  draw();
  const el = h('div', { class: 'tb-ask tb-ask-discard', role: 'group', 'aria-label': t('table.turn.discard') },
    h('div', { class: 'tb-discard-head' }, h('h2', null, tn('table.discard.title', count)), total),
    slots,
    h('div', { class: 'tb-discard-foot' },
      h('label', { class: 'toggle', title: t('table.slam.hint') }, box, h('span', { class: 'toggle-track' }), t('table.slam.announce')), done));
  return {
    el, pick, legal: free, get picks() { return picks; },
    suggest(hint) {
      picks = [...(hint?.cards || [])].filter((id) => free.has(id)).slice(0, count);
      draw();
      redraw();
    },
    /** The choice in progress, given back to the next panel when the language changes. */
    save: () => ({ picks, slam }),
    load(kept) {
      ({ picks, slam } = kept);
      box.checked = slam;
      draw();
      redraw();
    },
  };
}
