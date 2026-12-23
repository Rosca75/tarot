// Count the points of a few cards. Sorting them into pairs is the help, and the value of each
// pair appears after a wrong total.
import { h } from '../../../ui/dom.js';
import { t } from '../../../i18n/index.js';
import { play } from '../../../fx/sound.js';
import { flyFrom } from '../../../fx/anim.js';
import { judge } from '../judge.js';
import { render } from '../stage.js';
import { enter } from './show.js';

const MOST = 91;

/** − [ 12 ] + with real keyboard input. */
function stepper(onEnter) {
  const input = h('input', {
    class: 'input num', type: 'text', inputmode: 'numeric', maxlength: '2', value: '0', 'aria-label': t('learn.yourCount'),
    onInput: () => { input.value = input.value.replace(/\D/g, ''); },
    onFocus: () => input.select(),
    onKeydown: (e) => {
      const by = { ArrowUp: 1, ArrowDown: -1 }[e.key];
      if (by) { e.preventDefault(); add(by); } else if (e.key === 'Enter') onEnter();
    },
  });
  const read = () => Number(input.value || 0);
  const add = (by) => { input.value = String(Math.min(MOST, Math.max(0, read() + by))); play('tick'); };
  const button = (by, label, sign) => h('button', { type: 'button', class: 'btn btn-secondary', 'aria-label': label, onClick: () => add(by) }, sign);
  const el = h('div', { class: 'lcount' }, h('span', { class: 'llabel' }, t('learn.yourCount')),
    button(-1, t('learn.less'), '−'), input, button(1, t('learn.more'), '+'));
  return { el, read, focus: () => input.focus({ preventScroll: true }), lock: () => el.querySelectorAll('button, input').forEach((item) => { item.disabled = true; }) };
}

export function count(step, ctx) {
  let paired = Boolean(step.paired);
  const field = stepper(() => check());

  function draw(totals) {
    const before = new Map([...ctx.stage.querySelectorAll('.card')].map((el) => [el.dataset.card, el.getBoundingClientRect()]));
    const view = paired ? { pairs: step.pairs, hideTotals: !totals } : { cards: step.cards };
    const parts = render(ctx.stage, view, ctx.prefix);
    ctx.stage.append(field.el);
    if (!before.size) { enter(parts, ctx.scope); return; }
    for (const el of ctx.stage.querySelectorAll('.card')) flyFrom(el, before.get(el.dataset.card), { scope: ctx.scope });
  }

  function buttons() {
    ctx.actions([
      ...(paired ? [] : [{ id: 'pairs', label: t('learn.makePairs'), variant: 'secondary', onClick: () => { paired = true; draw(false); buttons(); } }]),
      { id: 'check', label: t('learn.check'), onClick: check },
    ]);
  }

  function check() {
    const { ok, why } = judge(step, field.read());
    paired = true;
    draw(true);
    if (ok) { field.lock(); ctx.done(ctx.text('.ok')); return; }
    buttons();
    ctx.wrong(why);
  }

  draw(false);
  ctx.say(ctx.text(), 'think');
  buttons();
  field.focus();
}
