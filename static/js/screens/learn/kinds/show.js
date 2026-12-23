// Pixel explains, the mat illustrates; the last step of the path opens the real table.
import { stagger, wait } from '../../../fx/anim.js';
import { play } from '../../../fx/sound.js';
import { render } from '../stage.js';

/** Cards and blocks come in one after the other. */
export function enter(parts, scope) {
  for (const part of parts) {
    const items = part.matches('.lhand, .lrow, .lfan, .lseats, .lbids, .lslate, .lsumup, .lpiles')
      ? [...part.children] : [...part.querySelectorAll('.card, .lseat')];
    stagger(items, [{ opacity: 0, translate: '0 -22px' }, { opacity: 1, translate: '0 0' }],
      { step: items.length > 12 ? 22 : 70, duration: 260, scope });
  }
}

export function show(step, ctx) {
  const parts = render(ctx.stage, step.view, ctx.prefix);
  enter(parts, ctx.scope);
  play('deal');
  ctx.say(ctx.text(), step.pose || 'teach');
  const dog = parts.find((part) => part.reveal);
  if (dog) wait(900, ctx.scope).then((ok) => { if (ok) { play('flip'); dog.reveal(); } });
  ctx.done();
}

export function launch(step, ctx) {
  enter(render(ctx.stage, step.view, ctx.prefix), ctx.scope);
  ctx.say(ctx.text(), 'wave');
  ctx.actions([{ id: 'launch', label: ctx.text('.button'), onClick: () => ctx.launch(step.config) }])
    .find((el) => el.dataset.action === 'launch').focus({ preventScroll: true });
}
