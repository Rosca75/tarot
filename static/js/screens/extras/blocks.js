// Building blocks of the rules reference: sections, paragraphs, tables and card pictures.
import { h } from '../../ui/dom.js';
import { t } from '../../i18n/index.js';
import { cardSvg, cardName } from '../../cards/index.js';
import { state } from '../../state.js';

/** A searchable section of a chapter. `aliases` are extra words the search accepts. */
export const section = (title, ...children) =>
  h('section', { class: 'ref-section' }, h('h3', null, title), children);

/** Paragraph with **strong** words. */
export function rich(text) {
  return String(text).split('**').map((part, i) => (i % 2 ? h('strong', null, part) : part));
}
export const p = (text, cls) => h('p', { class: cls }, rich(text));
export const list = (...items) => h('ul', { class: 'ref-list' }, items.map((i) => h('li', null, rich(i))));
export const note = (text) => h('p', { class: 'ref-note' }, rich(text));

/** table(['Head', …], [[cell, …], …]); the first cell of each row is its header. */
export function table(head, rows, caption) {
  return h('div', { class: 'ref-table-wrap' }, h('table', { class: 'ref-table num' },
    caption ? h('caption', null, caption) : null,
    h('thead', null, h('tr', null, head.map((c) => h('th', { scope: 'col' }, c)))),
    h('tbody', null, rows.map((row) => h('tr', null,
      row.map((c, i) => h(i ? 'td' : 'th', i ? null : { scope: 'row' }, c)))))));
}

/** One card picture. state: 'legal' | 'blocked' | ''. */
export function card(id, mark = '') {
  const name = cardName(id, t);
  const label = mark === 'legal' ? t('rules.legal', { card: name })
    : mark === 'blocked' ? t('rules.blocked', { card: name }) : name;
  return h('span', {
    class: ['card', 'ref-card', mark ? `is-${mark}` : ''], role: 'img', 'aria-label': label,
    html: `<span class="card-inner"><span class="card-face card-front">${cardSvg(id, { fourColours: state.settings.fourColours })}</span></span>`,
  });
}

/** A row of cards with an optional caption under it. items: 'H9' or ['H9', 'legal']. */
export function cards(items, caption, cls = '') {
  return h('figure', { class: ['ref-cards', items.length === 1 ? 'is-single' : '', cls] },
    h('div', { class: 'ref-fan' }, items.map((i) => card(...[].concat(i)))),
    caption ? h('figcaption', null, rich(caption)) : null);
}

/** A playing situation: what is on the table, what you hold, what you may play. */
export function situation({ title, trick, hand, caption }) {
  return h('figure', { class: 'ref-situation' },
    h('h4', null, title),
    h('div', { class: 'ref-situation-row' },
      h('div', { class: 'ref-zone ref-zone-table' },
        h('span', { class: 'ref-zone-name' }, t('rules.sit.table')),
        h('div', { class: 'ref-fan' }, trick.map((id) => card(id)))),
      h('div', { class: 'ref-zone' },
        h('span', { class: 'ref-zone-name' }, t('rules.sit.hand')),
        h('div', { class: 'ref-fan' }, hand.map((i) => card(...i))))),
    h('figcaption', null, rich(caption)));
}
