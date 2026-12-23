// The boards of the coach panel: what the hand holds, the points of each side, the trumps.
import { h } from '../../ui/dom.js';
import { t, tn, formatHalf } from '../../i18n/index.js';
import { isOudler, isTrump, rankOf } from './cards.js';
import { targetWith } from './contract.js';
import { createScale } from './scale.js';

export function trumpBoard() {
  const cells = Array.from({ length: 21 }, (_, i) => h('li', { class: 'num' }, String(i + 1)));
  const left = h('p', { class: 'tb-coach-left' });
  const el = h('section', { class: 'tb-coach-trumps' }, h('h3', null, t('table.coach.trumps')), h('ol', null, cells), left);
  return {
    el,
    render(view) {
      const seen = new Set((view.coach?.trumpsSeen || []).map(rankOf));
      const mine = new Set(view.hand.filter(isTrump).map(rankOf));
      cells.forEach((c, i) => {
        const state = mine.has(i + 1) ? 'mine' : seen.has(i + 1) ? 'seen' : 'out';
        c.className = `num is-${state}`;
        c.title = t(`table.coach.trump.${state}`); // i18n: table.coach.trump.*
      });
      left.textContent = tn('table.coach.left', 21 - new Set([...seen, ...mine]).size);
    },
  };
}

/** What matters in the hand before play starts: oudlers, trumps and kings. */
export function handFacts(view) {
  const kings = view.hand.filter((c) => !isTrump(c) && rankOf(c) === 14).length;
  return [tn('table.oudlers', view.hand.filter(isOudler).length), tn('table.coach.count.trumps', view.hand.filter(isTrump).length), kings ? tn('table.coach.count.kings', kings) : ''].filter(Boolean);
}

/** Why the flag stands higher than the bidding promised: the oudlers in hand are not won yet. */
function goalText(view) {
  const held = view.hand.filter(isOudler).length;
  const attack = view.taker === 0 || view.iAmPartner;
  if (!attack || !held) return '';
  return tn('table.coach.goal', held, { now: formatHalf(view.coach.target), then: targetWith(view.coach.attackOudlers + held) });
}

/** The 91 points, side against side. */
export function pointsBoard() {
  const scale = createScale();
  const sides = h('div', { class: 'tb-coach-sides' });
  const goal = h('p', { class: 'tb-coach-goal' });
  const el = h('section', { class: 'tb-coach-points' }, h('h3', null, t('table.coach.points')), sides, scale.el, goal);
  return {
    el,
    render(view) {
      const c = view.coach;
      scale.set({ attackPoints: c.attackPoints, defencePoints: c.defencePoints, target: c.target });
      sides.replaceChildren(
        h('span', { class: 'is-attack' }, t('table.attack'), ' ', h('b', { class: 'num' }, formatHalf(c.attackPoints)), h('small', null, tn('table.oudlers', c.attackOudlers))),
        h('span', { class: 'is-defence' }, t('table.defence'), ' ', h('b', { class: 'num' }, formatHalf(c.defencePoints))));
      goal.textContent = goalText(view);
      goal.hidden = !goal.textContent;
    },
  };
}
