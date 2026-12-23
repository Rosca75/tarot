// Second page of the result: all hands as they were dealt, the dog and the discard.
import { h } from '../../ui/dom.js';
import { t } from '../../i18n/index.js';
import { characterSvg } from '../../characters/index.js';
import { cardRow, seatName } from './cards.js';

function line(title, note, cards, face) {
  return h('div', { class: 'tb-reveal-line' },
    face ? h('span', { class: 'tb-reveal-face', 'aria-hidden': 'true', html: face }) : h('span', { class: 'tb-reveal-face' }),
    h('div', { class: 'tb-reveal-name' }, h('b', null, title), note ? h('small', null, note) : null),
    cardRow(cards, { title: null }));
}

export function handsPage(view, r) {
  const role = (seat) => (seat === r.taker ? 'taker' : seat === r.partner ? 'partner' : 'defender');
  const rows = r.hands.map((cards, seat) => line(
    seatName(view, seat), t(`role.${role(seat)}`), cards, characterSvg(view.seats[seat].character, 'idle')));
  const aside = h('div', { class: 'tb-reveal-aside' },
    line(t('term.dog'), '', r.dog), r.discard.length ? line(t('term.discard'), '', r.discard) : null);
  return [h('p', { class: 'tb-soft' }, t('table.result.hands.note')), ...rows, aside];
}
