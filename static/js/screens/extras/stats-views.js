// The blocks of the statistics screen: headline figures, success by role and contract,
// feats, and the detail by table. One hue for every meter: the labels carry the identity.
import { h } from '../../ui/dom.js';
import { t, tn, getLanguage, formatScore } from '../../i18n/index.js';

const count = (n) => new Intl.NumberFormat(getLanguage()).format(n);
export const percent = (part, whole) => (whole
  ? new Intl.NumberFormat(getLanguage(), { style: 'percent', maximumFractionDigits: 0 }).format(part / whole) : '—');

const meter = (part, whole) => h('span', { class: 'stats-meter', 'aria-hidden': 'true' },
  h('span', { style: { width: `${whole ? (100 * part) / whole : 0}%` } }));

const figure = (label, value, detail, bar) => h('div', { class: 'stats-figure' },
  h('span', { class: 'stats-label' }, label), h('strong', null, value),
  bar || null, detail ? h('span', { class: 'stats-detail' }, detail) : null);

export function overview(s) {
  return h('section', { class: 'panel stats-overview', 'aria-label': t('stats.overview') },
    figure(t('stats.dealsRate'), percent(s.dealsWon, s.deals),
      t('stats.wonOf', { won: count(s.dealsWon), total: count(s.deals) }), meter(s.dealsWon, s.deals)),
    figure(t('stats.matchesRate'), percent(s.matchesWon, s.matches),
      t('stats.wonOf', { won: count(s.matchesWon), total: count(s.matches) }), meter(s.matchesWon, s.matches)),
    figure(t('stats.totalScore'), formatScore(s.totalScore), t('stats.best', { score: formatScore(s.bestDealScore) })),
    figure(t('stats.streak'), count(s.streak.current), t('stats.streakBest', { n: count(s.streak.best) })));
}

function roleRow(name, tally) {
  const text = tally.taken
    ? t('stats.madeOf', { made: count(tally.made), taken: count(tally.taken) }) : t('stats.never');
  return h('tr', { class: tally.taken ? '' : 'is-none' },
    h('th', { scope: 'row' }, name),
    h('td', { class: 'stats-meter-cell' }, meter(tally.made, tally.taken)),
    h('td', { class: 'num stats-rate' }, percent(tally.made, tally.taken)),
    h('td', { class: 'num' }, text));
}

export function contracts(s) {
  const rows = ['petite', 'garde', 'gardeSans', 'gardeContre']
    .map((bid) => roleRow(t(`bid.${bid}`), s.contracts[bid])); // i18n: bid.*
  return h('section', { class: 'panel stats-contracts' },
    h('h2', null, t('stats.contracts')),
    h('p', { class: 'stats-detail' }, t('stats.contracts.hint')),
    h('table', null,
      h('tbody', null, rows),
      h('tbody', { class: 'stats-other' },
        s.partner.taken ? roleRow(t('stats.asPartner'), s.partner) : null,
        roleRow(t('stats.asDefence'), s.defence))));
}

export function extras(s) {
  const item = (label, value, detail) => h('div', { class: 'stats-feat' },
    h('strong', { class: 'num' }, value), h('span', null, label), detail ? h('span', { class: 'stats-detail' }, detail) : null);
  const { simple, double, triple } = s.poignees;
  return h('section', { class: 'panel stats-extras' },
    h('h2', null, t('stats.feats')),
    h('div', { class: 'stats-feats' },
      item(t('stats.slams'), count(s.slams.made), tn('stats.slamsAnnounced', s.slams.announced)),
      item(t('term.petitAuBout'), count(s.petitAuBout)),
      item(t('stats.handfuls'), count(simple + double + triple),
        t('stats.handfulsDetail', { simple: count(simple), double: count(double), triple: count(triple) }))));
}

function tableRow(row) {
  const taken = Object.values(row.contracts).reduce((a, c) => a + c.taken, 0);
  const made = Object.values(row.contracts).reduce((a, c) => a + c.made, 0);
  return h('tr', null,
    h('th', { scope: 'row' }, tn('stats.players', row.players)),
    h('td', null, t(`level.${row.level}.name`)), // i18n: level.*
    h('td', { class: 'num' }, count(row.deals)),
    h('td', { class: 'num' }, percent(row.dealsWon, row.deals)),
    h('td', { class: 'num' }, taken ? `${count(made)} / ${count(taken)}` : '—'),
    h('td', { class: 'num' }, `${count(row.matchesWon)} / ${count(row.matches)}`),
    h('td', { class: 'num' }, formatScore(row.totalScore)));
}

export function tables(list) {
  if (!list.length) return null;
  const heads = [t('stats.table'), t('stats.level'), t('stats.deals'), t('stats.dealsRate'),
    t('stats.contractsMade'), t('stats.matchesWon'), t('stats.score')];
  return h('section', { class: 'panel stats-tables' },
    h('h2', null, t('stats.byTable')),
    h('div', { class: 'stats-scroll' }, h('table', null,
      h('thead', null, h('tr', null, heads.map((x) => h('th', { scope: 'col' }, x)))),
      h('tbody', null, list.map(tableRow)))));
}
