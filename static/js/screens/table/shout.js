// Big moments in the middle of the table: a painted word, a sentence, sometimes cards.
import { h } from '../../ui/dom.js';
import { animate, flyFrom } from '../../fx/anim.js';
import { cardRow } from './cards.js';

/** onShow: called when words appear, so that the status line does not contradict them. */
export function createShout({ onShow } = {}) {
  const el = h('div', { class: 'tb-shout', role: 'status', hidden: true });

  /** Shows the words; the returned function takes them away. from: { card: rectangle } makes a
   *  card fly from its place on the table into the announcement. */
  function show({ word, text, cards, tone = 'lamp', from = {}, scope }) {
    onShow?.();
    const title = word ? h('p', { class: `tb-shout-word is-${tone}`, style: { '--len': String(word.length) } }, word) : null;
    const row = cards?.length ? cardRow(cards) : null;
    const line = text ? h('p', { class: 'tb-shout-text' }, text) : null;
    el.replaceChildren(...[title, row, line].filter(Boolean));
    el.classList.toggle('has-cards', Boolean(row));
    el.classList.toggle('has-word', Boolean(title));
    el.hidden = false;
    for (const c of row?.children || []) if (from[c.dataset.card]) flyFrom(c, from[c.dataset.card], { duration: 340, scope });
    animate(el, [{ opacity: 0 }, { opacity: 1 }], { duration: 160, scope });
    if (title) {
      animate(title, [
        { transform: 'scale(.4) rotate(-9deg)' }, { transform: 'scale(1.08) rotate(-2deg)', offset: 0.7 }, { transform: 'scale(1) rotate(-3deg)' },
      ], { duration: 420, scope });
    }
    if (line) animate(line, [{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }], { duration: 260, delay: 160, fill: 'backwards', scope });
    return hide;
  }

  function hide() { el.hidden = true; el.replaceChildren(); }

  /** Shows, waits with pace(ms), then hides. */
  async function during(options, hold, pace) {
    show(options);
    try {
      await pace(hold);
      await animate(el, [{ opacity: 1 }, { opacity: 0 }], { duration: 160, scope: options.scope });
    } finally {
      hide();
    }
  }

  return { el, show, hide, during };
}
