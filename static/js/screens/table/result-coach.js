// Pixel at the end of a deal, in coach mode: the score in two or three sentences, and the choice
// that cost the most. Every number comes from the DealResult.
import { h } from '../../ui/dom.js';
import { t, tn, formatHalf } from '../../i18n/index.js';
import { characterSvg } from '../../characters/index.js';
import { nameOf } from './cards.js';

/** The sentences: how many points were needed, how the score is worked out, the costliest card. */
export function scoreStory(r, worst) {
  const by = r.diff; // always positive: r.made says which way
  const need = tn('table.story.need', r.oudlers.length, { target: formatHalf(r.target), points: formatHalf(r.points) });
  const gap = !by ? t('table.story.exact') : tn(r.made ? 'table.story.over' : 'table.story.short', by);
  const simple = !r.petitAuBout && !r.poignees.length && !r.chelem.points;
  const sum = `(25 + ${by}) × ${r.multiplier} = ${r.base * r.multiplier}`;
  const pay = t(r.perDefender >= 0 ? 'table.story.pays' : 'table.story.gets', { points: Math.abs(r.perDefender) });
  const lines = [`${need} ${gap}`, `${t(simple ? 'table.story.sum' : 'table.story.sum.extra', { sum })} ${pay}`];
  if (worst) lines.push(t('table.story.worst', { n: worst.trick, card: nameOf(worst.best.card), points: worst.points }));
  return lines;
}

export const storyBox = (r, worst) => h('div', { class: 'tb-story' },
  h('span', { class: 'tb-story-face', 'aria-hidden': 'true', html: characterSvg('mouse', r.scores[0] > 0 ? 'happy' : 'idle') }),
  h('div', null, scoreStory(r, worst).map((line) => h('p', null, line))));
