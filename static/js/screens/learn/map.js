// The plan of the course: twelve stops across Paris, from dawn (trump 1) to night (trump 21).
import { mouseFull } from '../../characters/index.js';
import { trumpArt } from '../../cards/trumps.js';
import { t } from '../../i18n/index.js';
import { h } from '../../ui/dom.js';
import { plaque } from '../../ui/plaque.js';
import { stagger } from '../../fx/anim.js';
import { play } from '../../fx/sound.js';
import { LESSONS, nextLesson } from './lessons/index.js';
import { ANOTHER_GAME } from './lessons/first.js';
import { lessonTitle } from './text.js';
import { MAP, STOPS, planSvg } from './map-art.js';

const TICK = '<svg viewBox="0 0 24 24"><path d="M5 12.5l4.6 4.6L19 7.4" fill="none" stroke="#fff" stroke-width="3.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';

/** The picture of a trump cut to a square, for the round windows of the stops. */
const picture = (n) => `<svg viewBox="0 ${n === 1 || n === 13 ? 20 : 34} 160 160" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${trumpArt(n)}</svg>`;

function stop(lesson, i, { done, isNext, onOpen }) {
  const title = lessonTitle(lesson);
  const status = done ? t('learn.done') : isNext ? t('learn.nextStop') : '';
  const [x, y] = STOPS[i];
  return h('button', {
    type: 'button', class: ['lstop', done ? 'is-done' : '', isNext ? 'is-next' : ''],
    style: { left: `${(x / MAP.width) * 100}%`, top: `${(y / MAP.height) * 100}%` },
    'aria-label': [t('learn.stop', { n: i + 1, title }), status].filter(Boolean).join(', '),
    dataset: { lesson: lesson.id },
    onPointerenter: () => play('tick'),
    onClick: () => { play('select'); onOpen(lesson); },
  },
  h('span', { class: 'lwindow', html: picture(lesson.trump) }),
  h('span', { class: 'lstop-number num' }, i + 1),
  done ? h('span', { class: 'lstop-tick', html: TICK }) : null,
  h('span', { class: 'lstop-title' }, title),
  isNext ? h('span', { class: 'lguide', 'aria-hidden': 'true', html: mouseFull('point') }) : null);
}

function heading({ done, next, onOpen, onPlay, onExit }) {
  const label = next ? (done.length ? t('learn.resume') : t('learn.start')) : t('learn.again');
  const main = plaque({
    label, sub: next ? lessonTitle(next) : '', size: 'sm', className: 'lmap-go', attrs: { 'data-action': 'resume' },
    onClick: () => (next ? onOpen(next) : onPlay(ANOTHER_GAME)),
  });
  return h('header', { class: 'lmap-head' },
    h('button', { type: 'button', class: 'btn btn-ghost lback', onClick: onExit }, h('span', { 'aria-hidden': 'true' }, '←'), t('common.menu')),
    h('div', { class: 'lmap-title' }, h('h1', { class: 'display' }, t('learn.title')), h('p', null, t('learn.subtitle'))),
    h('div', { class: 'lmap-side' },
      h('span', { class: 'lmap-count num' }, t('learn.progress', { done: done.length, total: LESSONS.length })), main));
}

export function showMap(root, { done, focusId, onOpen, onPlay, onExit }) {
  const next = nextLesson(done);
  const stops = LESSONS.map((lesson, i) => stop(lesson, i, { done: done.includes(lesson.id), isNext: lesson === next, onOpen }));
  const reached = next ? LESSONS.indexOf(next) : LESSONS.length - 1;
  const plan = h('div', { class: 'lplan', html: planSvg(reached, [1, 2, 3].map((n) => t(`learn.streets.${n}`))) });
  plan.append(...stops);
  root.replaceChildren(h('div', { class: 'learn-map' }, heading({ done, next, onOpen, onPlay, onExit }),
    h('div', { class: 'lmap-space' }, plan)));
  stagger(stops, [{ opacity: 0, scale: '.6' }, { opacity: 1, scale: '1' }], { step: 45, duration: 260 });
  const start = stops.find((el) => el.dataset.lesson === focusId) || root.querySelector('[data-action="resume"]');
  start.focus({ preventScroll: true });
  return { stop: () => {} };
}
