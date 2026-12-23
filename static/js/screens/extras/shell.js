// Frame shared by the rules, statistics and settings screens: a header with the way back and
// the street plaque of the screen, then a body. Rebuilt when the language changes.
import { h, createCleanup } from '../../ui/dom.js';
import { plaque } from '../../ui/plaque.js';
import { t, onLanguageChange } from '../../i18n/index.js';
import { setIndexLetters } from '../../cards/index.js';
import { navigate } from '../../app.js';

export const goBack = () => navigate('menu');

/** The corner letters of the courts follow the language (V C D R, J C Q K…). */
export function syncCourtLetters() {
  setIndexLetters([t('card.index.11'), t('card.index.12'), t('card.index.13'), t('card.index.14')]);
}

function header(title) {
  return h('header', { class: 'x-head' },
    h('button', { type: 'button', class: 'btn btn-secondary x-back', 'data-focus': 'back', onClick: goBack },
      h('span', { 'aria-hidden': 'true' }, '←'), ' ', t('common.back')),
    plaque({ label: title, size: 'md', heading: 1, className: 'x-plaque' }));
}

/**
 * screen({title: () => string, render: (body, cleanup) => void}) -> {mount, unmount, onEscape}.
 * On a language change everything is rendered again, keeping the focused control and scroll.
 */
export function screen({ title, render }) {
  const cleanup = createCleanup();
  const inner = createCleanup();
  let root = null;

  function draw() {
    const scrolled = root.querySelector('.x-scroll')?.scrollTop || 0;
    const focused = root.contains(document.activeElement) ? document.activeElement.dataset.focus : null;
    inner.run();
    syncCourtLetters();
    const body = h('div', { class: 'x-body' });
    root.replaceChildren(header(title()), body);
    render(body, inner);
    const scroller = root.querySelector('.x-scroll');
    if (scroller) scroller.scrollTop = scrolled;
    if (focused) root.querySelector(`[data-focus="${focused}"]`)?.focus({ preventScroll: true });
  }

  return {
    mount(el) {
      root = el;
      cleanup.add(onLanguageChange(draw));
      draw();
    },
    unmount() {
      inner.run();
      cleanup.run();
      root = null;
    },
    onEscape: goBack,
  };
}
