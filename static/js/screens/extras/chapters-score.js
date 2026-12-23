// Counting and scoring (targets, formula, shares, worked example, calculator) and glossary.
import { t, formatHalf, formatScore } from '../../i18n/index.js';
import { h } from '../../ui/dom.js';
import { section, p, list, note, table, cards } from './blocks.js';
import { score, shares, TARGETS } from './score.js';
import { calculator } from './calculator.js';

const EXAMPLE = { players: 4, bid: 'garde', oudlers: 2, points: 94, petit: 1, poignees: { simple: 1 }, chelem: 'none' };

function example() {
  const r = score(EXAMPLE);
  const [taker, defence] = shares(4, r.perDefender, false);
  const params = {
    points: formatHalf(EXAMPLE.points), target: formatHalf(r.target), diff: r.diff, base: r.base,
    contract: r.contract, total: r.perDefender, taker: formatScore(taker.each), each: formatScore(defence.each),
  };
  const steps = [
    t('rules.score.example.s1', params), t('rules.score.example.s2', params),
    t('rules.score.example.s3', params), t('rules.score.example.s4', params),
    t('rules.score.example.s5', params),
  ];
  return [
    p(t('rules.score.example.story', params)),
    cards(['T1', 'T21'], t('rules.score.example.oudlers')),
    h('ol', { class: 'ref-steps' }, steps.map((s) => h('li', { class: 'num' }, s))),
  ];
}

function scoring() {
  const share = (label, taker, partner, def) => [label, taker, partner, def];
  return [
    section(t('rules.score.target.title'), p(t('rules.score.target.text')),
      table([t('term.oudlers'), t('rules.score.target.points')],
        TARGETS.map((half, n) => [String(n), formatHalf(half)])),
      note(t('rules.score.target.half'))),
    section(t('rules.score.formula.title'), p(t('rules.score.formula.text')),
      h('p', { class: 'ref-formula' }, t('rules.score.formula.line')),
      list(t('rules.score.formula.base'), t('rules.score.formula.petit'),
        t('rules.score.formula.handful'), t('rules.score.formula.slam'))),
    section(t('rules.score.share.title'), p(t('rules.score.share.text')),
      table([t('rules.players'), t('role.taker'), t('role.partner'), t('rules.score.share.each')], [
        share('3', '+2 S', '—', '−S'), share('4', '+3 S', '—', '−S'),
        share(t('rules.score.share.five'), '+2 S', '+S', '−S'),
        share(t('rules.score.share.alone'), '+4 S', '—', '−S'),
      ])),
    section(t('rules.score.example.title'), example()),
    section(t('rules.calc.title'), p(t('rules.calc.text')), calculator()),
  ];
}

const TERMS = ['trump', 'oudler', 'petit', 'excuse', 'dog', 'discard', 'taker', 'defence', 'partner',
  'trick', 'lead', 'follow', 'ruff', 'overtrump', 'undertrump', 'throw', 'handful', 'slam', 'petitAuBout', 'deal'];

function glossary() {
  // i18n: rules.gloss.*
  return TERMS.map((id) => h('section', { class: 'ref-section ref-term' },
    h('h3', null, t(`rules.gloss.${id}`)), p(t(`rules.gloss.${id}.def`))));
}

export const SCORE_CHAPTERS = [
  { id: 'score', title: () => t('rules.ch.score'), build: scoring },
  { id: 'glossary', title: () => t('rules.ch.glossary'), build: glossary },
];
