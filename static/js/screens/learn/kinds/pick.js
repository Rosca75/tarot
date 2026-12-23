// "Click the winning card" and "click all the cards you may play". Each click is answered
// at once: a right card gets a tick, a wrong one explains why and can be followed by another try.
import { play } from '../../../fx/sound.js';
import { h } from '../../../ui/dom.js';
import { t } from '../../../i18n/index.js';
import { judge } from '../judge.js';
import { render } from '../stage.js';
import { markRight, shake } from '../cards.js';
import { enter } from './show.js';

function clickable(step, ctx, onRight) {
  const onPick = (card, el) => {
    if (el.classList.contains('is-right') || ctx.stage.dataset.over === ctx.prefix) return;
    const { ok, why } = judge(step, card);
    if (ok) { markRight(el); play('play'); onRight(el); return; }
    el.classList.add('is-blocked');
    shake(el);
    ctx.wrong(why);
  };
  const parts = render(ctx.stage, step.view, ctx.prefix, { from: step.from, onPick });
  enter(parts, ctx.scope);
  const buttons = [...ctx.stage.querySelectorAll('button.card')];
  ctx.onHelp(() => {
    for (const el of buttons) if (step.answer.includes(el.dataset.card) && !el.classList.contains('is-right')) el.classList.add('is-suggested');
  });
  ctx.say(ctx.text(), 'point');
  return buttons;
}

/** The exercise is over: the cards stay visible but no longer react. */
function finish(ctx) {
  ctx.stage.dataset.over = ctx.prefix;
  ctx.done(ctx.text('.ok'));
}

export function pick(step, ctx) {
  delete ctx.stage.dataset.over;
  clickable(step, ctx, () => finish(ctx));
}

export function many(step, ctx) {
  delete ctx.stage.dataset.over;
  let found = 0;
  const total = step.answer.length;
  const tally = h('span', { class: 'ltally num' }, t('learn.found', { n: 0, total }));
  clickable(step, ctx, () => {
    found += 1;
    tally.textContent = t('learn.found', { n: found, total });
    if (found === total) finish(ctx);
  });
  ctx.stage.append(tally);
}
