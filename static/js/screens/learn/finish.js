// End of a lesson: Pixel cheers and the slate keeps the one thing to remember.
import { mouseFull } from '../../characters/index.js';
import { confetti, createScope, animate } from '../../fx/anim.js';
import { play } from '../../fx/sound.js';
import { t } from '../../i18n/index.js';
import { h } from '../../ui/dom.js';
import { plaque } from '../../ui/plaque.js';
import { lessonTitle, rich } from './text.js';

export function showFinish(root, lesson, { next, onNext, onMap }) {
  const scope = createScope();
  const button = plaque({
    label: t('learn.nextLesson'), sub: lessonTitle(next), size: 'md', onClick: onNext, attrs: { 'data-action': 'next-lesson' },
  });
  const pixel = h('div', { class: 'lfinish-pixel', 'aria-hidden': 'true', html: mouseFull('cheer') });
  root.replaceChildren(h('div', { class: 'lfinish' }, pixel,
    h('div', { class: 'lfinish-text' },
      h('h1', { class: 'display' }, t('learn.finished')),
      h('p', { class: 'lslate lfinish-note' }, rich(t(`lesson.${lesson.id}.recap`))),
      h('div', { class: 'lfinish-actions' }, button,
        h('button', { type: 'button', class: 'btn btn-ghost', onClick: onMap }, t('learn.map'))))));
  animate(pixel, [{ transform: 'translateY(60px) scale(.9)', opacity: 0 }, { transform: 'translateY(-14px)' }, { transform: 'none', opacity: 1 }], 520);
  play('win');
  confetti({ count: 110, length: 2400, scope });
  button.focus({ preventScroll: true });
  return { stop: () => scope.cancel() };
}
