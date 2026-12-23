// End of the match: the three best on the steps, the others beside, confetti for the winner.
import { h } from '../../ui/dom.js';
import { t, formatScore } from '../../i18n/index.js';
import { plaque } from '../../ui/plaque.js';
import { characterSvg } from '../../characters/index.js';
import { animate, confetti, wait } from '../../fx/anim.js';
import { play } from '../../fx/sound.js';
import { seatName } from './cards.js';

/** Seats from the best to the worst with their rank; equal scores share a rank. */
export function ranking(view) {
  const seats = [...view.seats].sort((a, b) => b.score - a.score || a.seat - b.seat);
  return seats.map((s) => ({ ...s, rank: 1 + seats.filter((o) => o.score > s.score).length }));
}

function step(view, s) {
  const mood = s.rank === 1 ? 'happy' : s.rank === 3 ? 'sad' : 'idle';
  return h('li', { class: ['tb-step', `is-rank-${s.rank}`, s.isHuman ? 'is-me' : ''] },
    h('span', { class: 'tb-step-face', 'aria-hidden': 'true', html: characterSvg(s.character, mood) }),
    h('b', { class: 'tb-step-name' }, seatName(view, s.seat)),
    h('span', { class: ['tb-step-score num', s.score < 0 ? 'is-minus' : ''] }, formatScore(s.score)),
    h('span', { class: 'tb-step-block display', 'aria-hidden': 'true' }, String(s.rank)));
}

function headline(view, list) {
  const first = list.filter((s) => s.rank === 1);
  const me = first.some((s) => s.isHuman);
  if (first.length > 1) return t(me ? 'table.podium.tie' : 'table.podium.tie.others');
  if (me) return t('table.podium.won');
  return t('table.podium.other', { name: seatName(view, first[0].seat) });
}

export function createPodium(view, actions) {
  const list = ranking(view);
  const mine = list.find((s) => s.isHuman);
  const steps = list.slice(0, 3).map((s) => step(view, s));
  const rest = list.slice(3).map((s) => h('li', { class: s.isHuman ? 'is-me' : '' },
    h('span', { class: 'num' }, `${s.rank}.`), h('span', { class: 'tb-split-face', 'aria-hidden': 'true', html: characterSvg(s.character, 'idle') }),
    h('b', null, seatName(view, s.seat)), h('span', { class: ['num', s.score < 0 ? 'is-minus' : ''] }, formatScore(s.score))));
  const again = plaque({ label: t('table.podium.again'), size: 'sm', onClick: actions.playAgain });
  const button = (label, onClick) => h('button', { type: 'button', class: 'btn btn-secondary', onClick: () => { play('select'); onClick(); } }, label);
  const el = h('div', { class: 'tb-overlay' }, h('div', { class: 'tb-podium', role: 'region', 'aria-label': t('table.podium.title') },
    h('h1', { class: 'display' }, headline(view, list)),
    h('p', null, mine.rank === 1 ? t('table.podium.text.won') : t('table.podium.text.rank', { rank: mine.rank, total: list.length })),
    h('ol', { class: 'tb-steps' }, steps),
    rest.length ? h('ol', { class: 'tb-podium-rest' }, rest) : null,
    h('footer', { class: 'tb-result-foot' }, button(t('common.menu'), actions.leave), button(t('table.scores'), actions.scores), again)));

  async function animateIn(scope) {
    [2, 1, 0].forEach((rank, i) => {
      if (steps[rank]) animate(steps[rank], [{ opacity: 0, transform: 'translateY(90px)' }, { opacity: 1, transform: 'none' }], { duration: 420, delay: 200 + i * 260, fill: 'backwards', scope });
    });
    await wait(800, scope);
    if (scope.cancelled) return;
    play(mine.rank === 1 ? 'win' : 'lose');
    if (mine.rank === 1) confetti({ scope });
  }
  return { el, animateIn, focus: () => again.focus({ preventScroll: true }) };
}
