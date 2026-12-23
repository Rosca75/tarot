// Runs one lesson: header, mat, teacher. Each step is mounted by the component of its kind,
// which talks to the player only through its context (context.js).
import { h, createCleanup } from '../../ui/dom.js';
import { t } from '../../i18n/index.js';
import { createScope } from '../../fx/anim.js';
import { createTeacher } from './teacher.js';
import { lessonTitle } from './text.js';
import { LESSON_IDS } from './lessons/index.js';
import { arrowKeys } from './cards.js';
import { KINDS } from './kinds/index.js';
import { createContext } from './context.js';

function header(lesson, onExit) {
  const n = LESSON_IDS.indexOf(lesson.id) + 1;
  const dots = h('div', { class: 'ldots', role: 'img' }, lesson.steps.map(() => h('span')));
  const el = h('header', { class: 'lbar' },
    h('button', { type: 'button', class: 'btn btn-ghost lback', onClick: onExit },
      h('span', { 'aria-hidden': 'true' }, '←'), t('learn.map')),
    h('h1', { class: 'ltitle' }, h('span', { class: 'lnumber num', 'aria-hidden': 'true' }, n), lessonTitle(lesson)),
    dots);
  const mark = (index) => {
    dots.setAttribute('aria-label', t('learn.step', { n: index + 1, total: lesson.steps.length }));
    [...dots.children].forEach((dot, i) => { dot.className = i < index ? 'is-past' : i === index ? 'is-now' : ''; });
  };
  return { el, mark };
}

/** runLesson(root, lesson, { onExit, onDone, onLaunch }) → { stop() }. onDone is called at the end. */
export function runLesson(root, lesson, { onExit, onDone, onLaunch }) {
  const bar = header(lesson, onExit);
  const stage = h('section', { class: 'lstage' });
  const teacher = createTeacher();
  let furthest = 0;   // steps before this one may be skipped when coming back to them
  let live = null;    // { scope, cleanup } of the mounted step

  arrowKeys(stage);
  root.replaceChildren(h('div', { class: 'learn-lesson' }, bar.el, stage, teacher.el));

  const close = () => { live?.scope.cancel(); live?.cleanup.run(); live = null; };

  /** The buttons that move along the lesson, for the step at `index`. */
  function moves(index) {
    const last = index === lesson.steps.length - 1;
    return {
      back: index > 0 && { id: 'back', label: t('learn.previous'), variant: 'ghost', onClick: () => open(index - 1) },
      next: { id: 'next', label: last ? t('learn.finish') : t('common.continue'), onClick: () => open(index + 1) },
    };
  }

  function open(index) {
    close();
    if (index >= lesson.steps.length) { onDone(); return; }
    const step = lesson.steps[index];
    live = { scope: createScope(), cleanup: createCleanup() };
    bar.mark(index);
    stage.className = `lstage lstage-${step.kind}`;
    stage.dataset.step = step.id;
    stage.replaceChildren();
    KINDS[step.kind](step, createContext({
      stage, teacher, ...live, ...moves(index), launch: onLaunch, prefix: `lesson.${lesson.id}.${step.id}`,
      settled: index < furthest, onSettled: () => { furthest = Math.max(furthest, index + 1); },
    }));
    if (!root.contains(document.activeElement) || document.activeElement === root) {
      stage.querySelector('button:not([disabled]), input')?.focus({ preventScroll: true });
    }
  }

  open(0);
  return { stop: close };
}
