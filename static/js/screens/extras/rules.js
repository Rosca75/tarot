// Rules reference: a side list of chapters, a search box and one long illustrated page.
import { h, clear } from '../../ui/dom.js';
import { t, tn } from '../../i18n/index.js';
import { screen } from './shell.js';
import { DEAL_CHAPTERS } from './chapters-deal.js';
import { PLAY_CHAPTERS } from './chapters-play.js';
import { SCORE_CHAPTERS } from './chapters-score.js';
import { search } from './search.js';

const CHAPTERS = [...DEAL_CHAPTERS, ...PLAY_CHAPTERS, ...SCORE_CHAPTERS];
let query = '';
let wanted = null; // chapter asked for by navigate('rules', {chapter})

function article(chapter) {
  return h('article', { class: 'ref-chapter', id: `ref-${chapter.id}`, 'aria-labelledby': `ref-t-${chapter.id}` },
    h('h2', { id: `ref-t-${chapter.id}`, tabindex: '-1' }, chapter.title()),
    chapter.build());
}

function navList(onPick) {
  return CHAPTERS.map((c, i) => h('li', null, h('button', {
    type: 'button', class: 'ref-link', 'data-chapter': c.id, 'data-focus': `ch-${c.id}`, onClick: () => onPick(c.id),
  }, h('span', { class: 'ref-link-n num', 'aria-hidden': 'true' }, String(i + 1)), h('span', null, c.title()))));
}

/** Marks in the side list the chapter being read. */
function spy(page, nav) {
  const top = page.getBoundingClientRect().top + 90;
  const visible = [...page.querySelectorAll('.ref-chapter:not([hidden])')];
  const atEnd = page.scrollTop + page.clientHeight >= page.scrollHeight - 4;
  let current = visible[0];
  for (const el of visible) if (el.getBoundingClientRect().top <= top) current = el;
  if (atEnd && page.scrollTop > 0) current = visible[visible.length - 1];
  for (const link of nav.querySelectorAll('.ref-link')) {
    const on = current?.id === `ref-${link.dataset.chapter}`;
    if (on) link.setAttribute('aria-current', 'true'); else link.removeAttribute('aria-current');
    link.parentElement.hidden = Boolean(query) && page.querySelector(`#ref-${link.dataset.chapter}`).hidden;
  }
}

function jump(page, id) {
  const el = page.querySelector(`#ref-${id}`);
  if (!el) return;
  page.scrollTop += el.getBoundingClientRect().top - page.getBoundingClientRect().top;
  el.querySelector('h2').focus({ preventScroll: true });
}

function render(body, cleanup) {
  const chapters = CHAPTERS.map(article);
  const status = h('p', { class: 'ref-status', role: 'status' });
  const page = h('div', { class: 'ref-page x-scroll selectable' }, status, chapters);
  const list = h('ol', { class: 'ref-links' });
  const input = h('input', {
    type: 'search', class: 'input ref-search', value: query, placeholder: t('rules.search'),
    'aria-label': t('rules.search'), 'data-focus': 'search', autocomplete: 'off', spellcheck: 'false',
  });
  const nav = h('nav', { class: 'ref-nav', 'aria-label': t('rules.contents') }, input, list);
  const apply = () => {
    query = input.value;
    const found = search(chapters, query);
    status.hidden = !query.trim();
    status.textContent = found ? tn('rules.found', found) : t('rules.nothing', { query: query.trim() });
    spy(page, nav);
  };
  clear(list).append(...navList((id) => jump(page, id)));
  cleanup.on(input, 'input', () => { page.scrollTop = 0; apply(); });
  cleanup.on(input, 'keydown', (e) => {
    if (e.key !== 'Escape' || !input.value) return;
    e.preventDefault(); // first Escape empties the search, the next one leaves
    input.value = '';
    apply();
  });
  cleanup.on(page, 'scroll', () => spy(page, nav), { passive: true });
  body.classList.add('ref-layout');
  body.append(nav, page);
  apply();
  requestAnimationFrame(() => {
    if (wanted) jump(page, wanted);
    wanted = null;
    spy(page, nav);
  });
}

const view = screen({ title: () => t('rules.title'), render });

export function mount(root, params = {}) {
  query = '';
  wanted = params.chapter || null;
  view.mount(root);
  root.querySelector('.ref-page')?.setAttribute('tabindex', '0');
}
export const { unmount, onEscape } = view;
