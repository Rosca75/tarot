// Click the cards from the weakest to the strongest; each one flies to its place.
import { flyFrom } from '../../../fx/anim.js';
import { play } from '../../../fx/sound.js';
import { h } from '../../../ui/dom.js';
import { judge } from '../judge.js';
import { cardEl, cardLine, markRight, shake } from '../cards.js';
import { enter } from './show.js';

export function sort(step, ctx) {
  let placed = 0;
  const n = { '--n': String(step.answer.length) };
  const slots = step.answer.map((_, i) => h('div', { class: 'lslot card' }, h('span', { class: 'num' }, i + 1)));

  const onPick = (card, el) => {
    if (el.classList.contains('is-gone')) return;
    const { ok, why } = judge(step, card, placed);
    if (!ok) { shake(el); ctx.wrong(why); return; }
    const there = cardEl(card);
    slots[placed].replaceChildren(there);
    markRight(there);
    flyFrom(there, el, { scope: ctx.scope });
    el.classList.add('is-gone');
    el.classList.remove('is-suggested');
    el.setAttribute('aria-hidden', 'true');
    el.tabIndex = -1;
    play('play');
    placed += 1;
    if (placed === step.answer.length) ctx.done(ctx.text('.ok'));
    else heap.querySelector('button:not(.is-gone)').focus({ preventScroll: true });
  };

  const heap = cardLine(step.cards, { onPick });
  heap.classList.add('lheap');
  ctx.stage.replaceChildren(h('div', { class: 'lrow lslots', style: n }, slots), heap);
  enter([heap], ctx.scope);
  ctx.onHelp(() => heap.querySelector(`[data-card="${step.answer[placed]}"]`).classList.add('is-suggested'));
  ctx.say(ctx.text(), 'point');
}
