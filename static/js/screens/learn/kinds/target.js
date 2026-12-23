// Turn the three oudlers on and off and watch the points the taker needs.
import { h } from '../../../ui/dom.js';
import { t } from '../../../i18n/index.js';
import { play } from '../../../fx/sound.js';
import { animate } from '../../../fx/anim.js';
import { cardEl } from '../cards.js';
import { TARGETS, chalk } from '../boards.js';
import { enter } from './show.js';

const OUDLERS = ['T1', 'T21', 'EX'];

export function target(step, ctx) {
  const taken = new Set();
  let reached = false;
  const figure = h('b', { class: 'num display' });
  const board = h('div', { class: 'lboard' });

  function refresh() {
    const count = taken.size;
    figure.textContent = TARGETS[count];
    animate(figure, [{ transform: 'scale(1.25)' }, { transform: 'none' }], 260);
    board.replaceChildren(chalk(TARGETS.map((need, i) => [t(`learn.oudlers.${i}`), need]), count));
  }

  const cards = OUDLERS.map((id) => cardEl(id, {
    onPick: (_, el) => {
      if (taken.has(id)) taken.delete(id); else taken.add(id);
      el.classList.toggle('is-selected', taken.has(id));
      el.setAttribute('aria-pressed', String(taken.has(id)));
      play('flip');
      refresh();
      if (!reached && taken.size === step.goal) { reached = true; ctx.done(ctx.text('.ok')); el.focus({ preventScroll: true }); }
    },
  }));
  for (const card of cards) card.setAttribute('aria-pressed', 'false');

  const row = h('div', { class: 'lrow', style: { '--n': '3' } }, cards);
  ctx.stage.replaceChildren(h('div', { class: 'ltarget' }, row,
    h('div', { class: 'lneed', role: 'status' }, figure, h('span', null, t('learn.target'))), board));
  refresh();
  enter([row], ctx.scope);
  ctx.say(ctx.text(), 'teach');
}
