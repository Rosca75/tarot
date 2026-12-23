// A question with two to four answers under a picture.
import { h } from '../../../ui/dom.js';
import { play } from '../../../fx/sound.js';
import { judge } from '../judge.js';
import { render } from '../stage.js';
import { optionLabel } from '../text.js';
import { markRight, shake } from '../cards.js';
import { enter } from './show.js';

export function choice(step, ctx) {
  const parts = render(ctx.stage, step.view, ctx.prefix);
  enter(parts, ctx.scope);
  let over = false;
  const buttons = step.options.map((option) => h('button', {
    type: 'button', class: ['loption', /^\d+$/.test(option) ? 'num is-number' : ''], dataset: { option },
    onClick: (e) => answer(option, e.currentTarget),
  }, optionLabel(ctx.prefix, option)));

  function answer(option, el) {
    if (over) return;
    const { ok, why } = judge(step, option);
    if (!ok) {
      el.classList.add('is-wrong');
      shake(el);
      ctx.wrong(why);
      return;
    }
    over = true;
    play('bid');
    markRight(el);
    for (const button of buttons) if (button !== el) button.disabled = true;
    parts.find((part) => part.reveal)?.reveal();
    ctx.done(ctx.text('.ok'));
  }

  ctx.stage.append(h('div', { class: 'loptions' }, buttons));
  ctx.onHelp(() => buttons[step.options.indexOf(step.answer)].classList.add('is-suggested'));
  ctx.say(ctx.text(), 'think');
}
