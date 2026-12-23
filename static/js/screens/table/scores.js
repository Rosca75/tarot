// The score sheet of the match and the last trick, both as dialogs (the game waits behind).
import { h } from '../../ui/dom.js';
import { t, formatScore } from '../../i18n/index.js';
import { openDialog } from '../../ui/dialog.js';
import { characterSvg } from '../../characters/index.js';
import { cardEl, seatName } from './cards.js';

const minus = (n) => (n < 0 ? 'is-minus' : '');

function sheet(view) {
  const seats = view.seats.map((s) => s.seat);
  const best = Math.max(...view.seats.map((s) => s.score));
  const head = h('tr', null, h('th', { scope: 'col', class: 'tb-sheet-deal' }, t('table.sheet.deal')), seats.map((seat) => h('th', { scope: 'col' },
    h('span', { class: 'tb-sheet-face', 'aria-hidden': 'true', html: characterSvg(view.seats[seat].character) }), h('span', null, seatName(view, seat)))));
  const rows = view.history.map((d) => h('tr', null,
    h('th', { scope: 'row' }, h('span', { class: 'num' }, `${d.deal}. `), t(`bid.${d.contract}`), // i18n: bid.*
      h('small', { class: d.made ? 'is-made' : 'is-lost' }, t(d.made ? 'table.sheet.made' : 'table.sheet.lost'))),
    seats.map((seat) => h('td', { class: ['num', minus(d.scores[seat]), seat === d.taker ? 'is-taker' : ''], title: seat === d.taker ? t('role.taker') : null }, formatScore(d.scores[seat])))));
  const foot = h('tr', null, h('th', { scope: 'row' }, t('table.sheet.total')), view.seats.map((s) => h('td', { class: ['num', minus(s.score), s.score === best ? 'is-best' : ''] }, formatScore(s.score))));
  return h('table', { class: 'tb-sheet' }, h('thead', null, head), h('tbody', null, rows), h('tfoot', null, foot));
}

export function showScores(view) {
  const content = view.history.length ? [sheet(view), h('p', { class: 'tb-soft tb-sheet-note' }, h('span', { class: 'tb-sheet-key' }), ' ', t('table.sheet.key'))]
    : h('p', null, t('table.sheet.empty'));
  return openDialog({ title: t('table.scores'), content, className: 'dialog-wide tb-sheet-dialog', actions: [{ label: t('common.close'), variant: 'primary', autofocus: true }] });
}

export function showLastTrick(view) {
  const last = view.lastTrick;
  if (!last) return null;
  const cards = h('div', { class: 'tb-last' }, last.plays.map((p, i) => h('figure', { class: p.seat === last.winner ? 'is-winner' : '' },
    cardEl(p.card, { states: p.seat === last.winner ? 'is-winning' : '' }),
    h('figcaption', null, h('b', null, seatName(view, p.seat)),
      h('small', null, p.seat === last.winner ? t('table.last.winner') : i ? '' : t('table.last.leader'))))));
  return openDialog({ title: t('table.lastTrick'), content: cards, className: 'tb-last-dialog', actions: [{ label: t('common.close'), variant: 'primary', autofocus: true }] });
}
