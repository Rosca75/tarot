// The dog on the table: face down during the auction, turned over for everybody, then taken.
import { h } from '../../ui/dom.js';
import { t } from '../../i18n/index.js';
import { flipCard, wait } from '../../fx/anim.js';
import { play } from '../../fx/sound.js';
import { backEl, cardEl } from './cards.js';

export function createDog() {
  const cards = h('div', { class: 'tb-dog-cards' });
  const label = h('span', { class: 'tb-dog-label' });
  const el = h('div', { class: 'tb-dog', hidden: true }, cards, label);
  let shown = ''; // what is drawn: 'back6' or the list of cards

  function draw(key, nodes) {
    if (key === shown) return;
    shown = key;
    cards.replaceChildren(...nodes());
    cards.style.setProperty('--n', String(cards.children.length || 1));
  }
  const drawBacks = (count) => draw(`back${count}`, () => Array.from({ length: count }, () => backEl()));
  const drawFaces = (ids) => draw(ids.join(), () => ids.map((id) => cardEl(id)));

  function render(view) {
    const visible = view.dog.location === 'table' && view.phase !== 'cancelled' && view.phase !== 'none';
    el.hidden = !visible;
    label.textContent = t('term.dog');
    el.classList.toggle('is-open', Boolean(visible && view.dog.cards));
    if (!visible) draw('', () => []);
    else if (view.dog.cards) drawFaces(view.dog.cards);
    else drawBacks(view.dog.count);
  }

  /** Turns the cards over one after the other. */
  async function reveal(ids, scope) {
    drawBacks(ids.length);
    el.hidden = false;
    el.classList.add('is-open');
    shown = ids.join();
    await Promise.all([...cards.children].map(async (back, i) => {
      await wait(i * 130, scope);
      play('flip');
      await flipCard(back, () => {
        back.classList.remove('has-back', 'is-face-down');
        back.firstChild.innerHTML = cardEl(ids[i]).firstChild.innerHTML;
        back.dataset.card = ids[i];
      }, { duration: 420, scope });
    }));
  }

  /** Face down on the table, whatever the view says (a cancelled deal is still dealt). */
  const lay = (count) => { drawBacks(count); label.textContent = t('term.dog'); el.classList.remove('is-open'); el.hidden = false; };

  return {
    el, render, reveal, lay,
    items: () => [...cards.children],
    rectOf: (id) => cards.querySelector(`[data-card="${id}"]`)?.getBoundingClientRect(),
    hide: () => { el.hidden = true; draw('', () => []); },
  };
}
