// Five players: the taker calls a king (or a lower court when Go says so).
import { h } from '../../ui/dom.js';
import { t } from '../../i18n/index.js';
import { cardEl, nameOf, rankOf } from './cards.js';

export function createCall(view, { act }) {
  const own = new Set(view.hand);
  const cards = view.callable.map((id) => h('div', { class: ['tb-call-card', own.has(id) ? 'is-own' : ''] },
    cardEl(id, { tag: 'button', states: 'is-legal', title: nameOf(id), onClick: () => act('call', id) }),
    own.has(id) ? h('span', { class: 'tb-call-own' }, t('table.call.own')) : null));
  const rank = view.callable.length ? rankOf(view.callable[0]) : 14;
  const el = h('div', { class: 'tb-ask tb-ask-call', role: 'group', 'aria-label': t('table.turn.call') },
    h('h2', null, rank === 14 ? t('table.call.title') : t('table.call.other')),
    h('p', null, t('table.call.text')),
    h('div', { class: 'tb-call-cards' }, cards));
  return {
    el, arrows: true,
    focus: () => el.querySelector('button')?.focus({ preventScroll: true }),
    suggest(hint) {
      for (const c of el.querySelectorAll('.card')) c.classList.toggle('is-suggested', c.dataset.card === hint?.card);
    },
  };
}
