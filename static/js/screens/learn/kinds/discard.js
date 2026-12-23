// Build a real discard: six of the taker's 24 cards.
import { h } from '../../../ui/dom.js';
import { t } from '../../../i18n/index.js';
import { play } from '../../../fx/sound.js';
import { discardRefusal, judgeDiscard } from '../judge.js';
import { cardEl, cardLine, shake } from '../cards.js';
import { enter } from './show.js';

export function discard(step, ctx) {
  const chosen = [];
  let over = false;
  const tally = h('span', { class: 'llabel num' });
  const slots = Array.from({ length: step.size }, () => h('div', { class: 'lslot card' }));

  function refresh() {
    slots.forEach((slot, i) => {
      const card = chosen[i];
      if ((slot.firstChild?.dataset?.card || '') === (card || '')) return;
      slot.replaceChildren(...(card ? [cardEl(card)] : []));
    });
    tally.textContent = t('learn.discardCount', { n: chosen.length, total: step.size });
    if (!over) ctx.actions([{ id: 'check', label: t('learn.check'), disabled: chosen.length !== step.size, onClick: check }]);
  }

  function onPick(card, el) {
    if (over) return;
    const refused = discardRefusal(card);
    if (refused) { shake(el); ctx.wrong(refused); return; }
    const at = chosen.indexOf(card);
    if (at < 0 && chosen.length === step.size) { shake(el); play('error'); return; }
    if (at < 0) chosen.push(card); else chosen.splice(at, 1);
    el.classList.toggle('is-selected', at < 0);
    el.classList.remove('is-suggested');
    el.setAttribute('aria-pressed', String(at < 0));
    play('play');
    refresh();
  }

  function check() {
    const { ok, best, why } = judgeDiscard(step, chosen);
    if (!ok) { ctx.wrong(why); return; }
    over = true;
    ctx.done(ctx.text(best ? '.ok' : '.good'));
  }

  const line = cardLine(step.hand, { overlap: true, onPick });
  ctx.stage.replaceChildren(
    h('div', { class: 'lpart ldiscard' }, tally, h('div', { class: 'lrow', style: { '--n': String(step.size) } }, slots)),
    h('div', { class: 'lpart lmine' }, h('span', { class: 'llabel' }, t('learn.yourHand')), line));
  ctx.stage.classList.add('has-hand');
  enter([line], ctx.scope);
  ctx.onHelp(() => {
    for (const el of line.children) el.classList.toggle('is-suggested', step.best.includes(el.dataset.card) && !chosen.includes(el.dataset.card));
  });
  refresh();
  ctx.say(ctx.text(), 'point');
}
