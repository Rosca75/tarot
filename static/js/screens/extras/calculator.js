// Interactive score calculator of the rules screen: pick what happened, read the score.
// The choices are kept while the application runs, so a language change keeps them.
import { h } from '../../ui/dom.js';
import { t, formatHalf, formatScore } from '../../i18n/index.js';
import { score, shares } from './score.js';
import { segmented, field, stepper } from './controls.js';

const input = {
  players: 4, bid: 'garde', oudlers: 1, points: 104, petit: 0,
  poignees: { simple: 0, double: 0, triple: 0 }, chelem: 'none', alone: false,
};

const BIDS = ['petite', 'garde', 'gardeSans', 'gardeContre'];
const CHELEMS = ['none', 'announced', 'made', 'failed', 'defence'];

function handfulRow(update) {
  const one = (level, label) => h('span', { class: 'calc-handful' }, h('span', null, label),
    stepper({ label, value: input.poignees[level], min: 0, max: 2, focus: `calc-${level}`,
      onChange: (v) => { input.poignees[level] = v; update(); } }));
  return h('div', { class: 'calc-handfuls' },
    one('simple', t('rules.handful.simple')), one('double', t('rules.handful.double')),
    one('triple', t('rules.handful.triple')));
}

function pointsControl(update) {
  const value = h('output', { class: 'calc-points num', for: 'calc-points' });
  const range = h('input', {
    type: 'range', class: 'slider', id: 'calc-points', min: 0, max: 182, step: 1, value: input.points,
    'data-focus': 'calc-points',
    onInput: (e) => { input.points = Number(e.target.value); update(); },
  });
  const show = () => {
    value.textContent = formatHalf(input.points);
    range.setAttribute('aria-valuetext', formatHalf(input.points));
  };
  return { el: h('div', { class: 'calc-range' }, range, value), show };
}

function breakdown(r) {
  const line = (label, value, cls) => h('div', { class: ['calc-line', cls] }, h('span', null, label), h('span', { class: 'num' }, value));
  const sign = r.made ? '+' : '−';
  return [
    h('p', { class: ['calc-verdict', r.made ? 'is-made' : 'is-lost'] },
      r.made ? t('rules.calc.made', { n: r.diff }) : t('rules.calc.lost', { n: r.diff })),
    line(t('rules.calc.target'), formatHalf(r.target)),
    line(t('rules.calc.base', { n: r.diff }), `${sign}${r.base}`),
    r.petit ? line(t('term.petitAuBout'), formatScore(r.petit)) : null,
    line(t('rules.calc.times', { n: r.multiplier }), formatScore(r.contract)),
    r.poignees ? line(t('term.handful'), formatScore(r.poignees)) : null,
    r.chelem ? line(t('term.slam'), formatScore(r.chelem)) : null,
    line(t('rules.calc.total'), formatScore(r.perDefender), 'calc-total'),
  ];
}

function scoreboard(r) {
  const rows = shares(input.players, r.perDefender, input.alone).map((s) => h('div', { class: 'calc-line' },
    h('span', null, s.count > 1 ? t('rules.calc.defenders', { n: s.count }) : t(`role.${s.role}`)), // i18n: role.*
    h('strong', { class: ['num', s.each < 0 ? 'is-minus' : ''] }, formatScore(s.each))));
  return h('div', { class: 'calc-shares' }, rows);
}

export function calculator() {
  const result = h('div', { class: 'calc-result', 'aria-live': 'polite' });
  const aloneBox = h('div', { class: 'calc-alone' });
  let points = null;
  function update() {
    const r = score(input);
    points.show();
    aloneBox.hidden = input.players !== 5;
    result.replaceChildren(...breakdown(r).filter(Boolean), scoreboard(r));
  }
  const pick = (key, options, label, focus) => field(label, segmented({
    label, focus, value: input[key], options,
    onChange: (v) => { input[key] = v; update(); },
  }));
  points = pointsControl(() => update());
  aloneBox.append(pick('alone', [[false, t('rules.calc.withPartner')], [true, t('rules.calc.alone')]], t('role.partner'), 'calc-alone'));
  const form = h('div', { class: 'calc-form' },
    pick('players', [3, 4, 5].map((n) => [n, String(n)]), t('rules.players'), 'calc-players'),
    aloneBox,
    pick('bid', BIDS.map((b) => [b, t(`bid.${b}`)]), t('rules.bids.bid'), 'calc-bid'), // i18n: bid.*
    pick('oudlers', [0, 1, 2, 3].map((n) => [n, String(n)]), t('rules.calc.oudlers'), 'calc-oudlers'),
    field(t('rules.calc.points'), points.el),
    pick('petit', [[0, t('rules.calc.nobody')], [1, t('rules.calc.attack')], [-1, t('rules.calc.defence')]], t('term.petitAuBout'), 'calc-petit'),
    field(t('rules.calc.handfuls'), handfulRow(() => update())),
    // i18n: rules.calc.slam.*
    pick('chelem', CHELEMS.map((c) => [c, t(`rules.calc.slam.${c}`)]), t('term.slam'), 'calc-slam'));
  update();
  return h('div', { class: 'calc' }, form, result);
}
