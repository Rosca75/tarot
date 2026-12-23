// Pixel, the speech bubble and the buttons, at the bottom of every lesson.
import { mouseFull } from '../../characters/index.js';
import { h } from '../../ui/dom.js';
import { play } from '../../fx/sound.js';
import { animate } from '../../fx/anim.js';
import { rich } from './text.js';

export function createTeacher() {
  const pixel = h('div', { class: 'lpixel', 'aria-hidden': 'true' });
  const words = h('p', { class: 'lwords', role: 'status', 'aria-live': 'polite' });
  const buttons = h('div', { class: 'lactions' });
  const bubble = h('div', { class: 'lbubble' }, words, buttons);
  const el = h('section', { class: 'lteacher' }, pixel, bubble);
  let pose = '';

  /** tone: '' | 'right' | 'wrong' colours the edge of the bubble. */
  function say(text, nextPose = 'teach', tone = '') {
    words.replaceChildren(...rich(text));
    bubble.dataset.tone = tone;
    if (nextPose !== pose) {
      pose = nextPose;
      pixel.innerHTML = mouseFull(pose);
    }
    animate(pixel, [{ transform: 'translateY(9px) scale(.97)' }, { transform: 'none' }], 240);
    animate(words, [{ opacity: 0.2, transform: 'translateY(5px)' }, { opacity: 1, transform: 'none' }], 200);
  }

  /** actions: [{ label, onClick, variant, id, disabled }]; replaces the row and returns the buttons. */
  function setActions(actions) {
    const made = actions.map(({ label, onClick, variant = 'primary', id, disabled }) => h('button', {
      type: 'button', class: ['btn', `btn-${variant}`], disabled: Boolean(disabled), dataset: { action: id || 'next' },
      onClick: () => { play('select'); onClick(); },
    }, label));
    buttons.replaceChildren(...made);
    return made;
  }

  return { el, say, setActions };
}
