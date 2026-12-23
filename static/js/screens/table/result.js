// End of a deal: how it ended for the player, the points against the target, the bill line by line, who gets what.
// A second page shows every hand, the dog and the discard.
import { h } from '../../ui/dom.js';
import { t, tn, formatHalf, formatScore } from '../../i18n/index.js';
import { plaque } from '../../ui/plaque.js';
import { characterSvg } from '../../characters/index.js';
import { animate, stagger } from '../../fx/anim.js';
import { play } from '../../fx/sound.js';
import { nameOf, seatName } from './cards.js';
import { billLines, shares } from './bill.js';
import { countUp, createScale } from './scale.js';
import { handsPage } from './result-hands.js';
import { storyBox } from './result-coach.js';

/** The title, from the human's side: their contract, or their defence. */
function title(view, r) {
  const attack = r.taker === 0 || r.partner === 0;
  const won = r.scores[0] > 0;
  if (won !== (attack === r.made)) return t('table.bill.slam.failed'); // the slam announced weighed more than the contract
  if (attack) return t(won ? 'table.result.attack.won' : 'table.result.attack.lost');
  return t(won ? 'table.result.defence.won' : 'table.result.defence.lost');
}

function contractLine(view, r) {
  const taker = seatName(view, r.taker);
  const partner = r.partner >= 0 && r.partner !== r.taker ? seatName(view, r.partner) : '';
  const by = Math.abs(r.diff);
  return h('p', null,
    h('b', { class: 'tb-result-bid' }, t(r.made ? 'table.result.made' : 'table.result.lost', { bid: t(`bid.${r.bid}`) })), ' ',
    partner ? t('table.result.with', { name: taker, partner }) : t('table.result.alone', { name: taker }), ' ',
    !by ? t('table.result.exact') : r.made ? tn('table.result.by', by) : tn('table.result.missing', by));
}

/** Everything here is about the human: face, colour, words and score. */
function headline(view, r) {
  const won = r.scores[0] > 0;
  const face = h('span', { class: 'tb-result-face', 'aria-hidden': 'true', html: characterSvg(view.seats[0].character, won ? 'happy' : 'sad') });
  const score = h('b', { class: 'tb-result-score num' }, formatScore(r.scores[0]));
  const el = h('header', { class: ['tb-result-head', won ? 'is-won' : 'is-lost'] }, face,
    h('div', { class: 'tb-result-words' }, h('h1', { class: 'display' }, title(view, r)), contractLine(view, r)), score);
  const animateIn = (scope) => {
    animate(face, [{ transform: 'scale(.6)' }, { transform: `scale(1.12) rotate(${won ? 6 : -4}deg)` }, { transform: 'none' }], { duration: 480, delay: 260, fill: 'backwards', scope });
    animate(score, [{ transform: 'scale(.3)', opacity: 0 }, { transform: 'scale(1.25)', opacity: 1, offset: 0.6 }, { transform: 'none' }], { duration: 460, delay: 420, fill: 'backwards', scope });
  };
  return { el, animateIn };
}

/** Points against the target; returns the element and its opening animation. */
function points(r, story) {
  const scale = createScale();
  const value = h('b', { class: 'num' }, formatHalf(r.points));
  const rest = h('b', { class: 'num' }, formatHalf(182 - r.points));
  const oudlers = r.oudlers.length ? r.oudlers.map(nameOf).join(', ') : t('table.result.noOudler');
  const el = h('div', { class: 'tb-result-points' },
    h('div', { class: 'tb-result-sides' }, h('span', { class: 'is-attack' }, t('table.attack'), ' ', value), h('span', { class: 'is-defence' }, rest, ' ', t('table.defence'))),
    scale.el,
    story || h('p', null, t('table.result.target', { target: formatHalf(r.target), oudlers: tn('table.oudlers', r.oudlers.length) }),
      r.oudlers.length ? h('span', { class: 'tb-soft' }, ` (${oudlers})`) : null));
  scale.set({ attackPoints: r.points, defencePoints: 182 - r.points, target: r.target });
  const animateIn = (scope) => {
    scale.set({ attackPoints: 0, defencePoints: 0, target: r.target });
    requestAnimationFrame(() => requestAnimationFrame(() => scale.set({ attackPoints: r.points, defencePoints: 182 - r.points, target: r.target })));
    countUp(rest, 182 - r.points, { ms: 1100, format: formatHalf, scope });
    return countUp(value, r.points, { ms: 1100, format: formatHalf, scope });
  };
  return { el, animateIn };
}

function bill(view, r) {
  const rows = billLines(r).map((line) => h('tr', { class: line.kind ? `is-${line.kind}` : '' },
    h('th', { scope: 'row' }, line.label, line.note ? h('small', null, line.note) : null), h('td', { class: 'num' }, line.value)));
  return h('section', { class: 'tb-bill' }, h('h2', null, t('table.bill.title')), h('table', null, h('tbody', null, rows)));
}

function split(view, r) {
  const rows = shares(r).map(({ seat, role, times }) => {
    const s = view.seats[seat];
    return h('li', { class: s.isHuman ? 'is-me' : '' },
      h('span', { class: 'tb-split-face', 'aria-hidden': 'true', html: characterSvg(s.character, r.scores[seat] > 0 ? 'happy' : 'sad') }),
      h('span', { class: 'tb-split-name' }, h('b', null, seatName(view, seat)), h('small', null, t(`role.${role}`), times > 1 ? ` ×${times}` : '')),
      h('b', { class: ['tb-split-score num', r.scores[seat] < 0 ? 'is-minus' : ''] }, formatScore(r.scores[seat])),
      h('span', { class: 'tb-split-total num', title: t('table.result.total') }, formatScore(s.score)));
  });
  return h('section', { class: 'tb-split' },
    h('h2', null, t('table.result.split'), h('small', null, t('table.result.total'))), h('ul', { class: 'tb-split-list' }, rows));
}

/** result panel: { el, animateIn(scope), focus() }. worst: see result-coach.js. */
export function createResult(view, actions, worst = null) {
  const r = view.result;
  const head = headline(view, r);
  const score = points(r, view.config.coach ? storyBox(r, worst) : null);
  const main = h('div', { class: 'tb-result-main' }, score.el, bill(view, r), split(view, r));
  const cards = h('div', { class: 'tb-reveal', hidden: true }); // drawn on demand: it is a whole deck
  const over = view.awaiting === 'gameOver';
  const swap = h('button', {
    type: 'button', class: 'btn btn-secondary', 'aria-pressed': 'false',
    onClick: () => {
      play('flip');
      const showCards = cards.hidden;
      if (!cards.firstChild) cards.append(...handsPage(view, r));
      cards.hidden = !showCards;
      main.hidden = showCards;
      swap.textContent = t(showCards ? 'table.result.back' : 'table.result.hands');
      swap.setAttribute('aria-pressed', String(showCards));
    },
  }, t('table.result.hands'));
  const go = plaque({ label: t(over ? 'table.result.podium' : 'table.result.next'), size: 'sm', onClick: over ? actions.podium : actions.nextDeal });
  const el = h('div', { class: 'tb-overlay' }, h('div', { class: 'tb-result', role: 'region', 'aria-label': t('table.result.title') },
    head.el, main, cards,
    h('footer', { class: 'tb-result-foot' }, swap, h('button', { type: 'button', class: 'btn btn-secondary', onClick: () => { play('select'); actions.scores(); } }, t('table.scores')), go)));

  async function animateIn(scope) {
    const panel = el.firstChild;
    animate(panel, [{ opacity: 0, transform: 'translateY(40px) scale(.97)' }, { opacity: 1, transform: 'none' }], { duration: 320, scope });
    stagger(el.querySelectorAll('.tb-bill tr'), [{ opacity: 0, transform: 'translateX(-10px)' }, { opacity: 1, transform: 'none' }], { step: 150, delay: 700, duration: 220, scope });
    stagger(el.querySelectorAll('.tb-split li'), [{ opacity: 0 }, { opacity: 1 }], { step: 90, delay: 1000, duration: 240, scope });
    head.animateIn(scope);
    await score.animateIn(scope);
  }
  return { el, animateIn, focus: () => go.focus({ preventScroll: true }) };
}
