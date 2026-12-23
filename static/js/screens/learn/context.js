// What a step can do: speak through Pixel, put buttons under the bubble, say right or wrong.
import { t } from '../../i18n/index.js';
import { play } from '../../fx/sound.js';
import { whyText } from './text.js';

const FAILS_BEFORE_HELP = 2;

/**
 * createContext({ stage, teacher, scope, cleanup, prefix, back, next, settled, onSettled, launch }) → ctx.
 * `settled` is true for a step already done once: "Continue" is there from the start.
 */
export function createContext({ stage, teacher, scope, cleanup, prefix, back, next, settled, onSettled, launch }) {
  let fails = 0;
  let extra = [];
  let reveal = null;

  const help = () => reveal && !settled && fails >= FAILS_BEFORE_HELP
    && { id: 'help', label: t('learn.showMe'), variant: 'secondary', onClick: () => reveal() };
  const draw = () => teacher.setActions([back, help(), ...extra, settled && next].filter(Boolean));

  const ctx = {
    stage, prefix, scope, cleanup, launch,
    text: (key = '') => t(`${prefix}${key}`),
    say: (text, pose = 'point') => teacher.say(text, pose),
    /** Buttons of the step itself, shown before "Continue". */
    actions(list) { extra = list; return draw(); },
    onHelp(fn) { reveal = fn; },
    wrong(token, base = prefix) {
      fails += 1;
      play('error');
      teacher.say(whyText(base, token), 'oops', 'wrong');
      draw();
    },
    right(text) { fails = 0; play('plaque'); teacher.say(text, 'cheer', 'right'); draw(); },
    /** The step is finished: "Continue" appears and takes the focus. */
    done(text) {
      settled = true;
      extra = [];
      onSettled();
      if (text) ctx.right(text); else draw();
      teacher.el.querySelector('[data-action="next"]')?.focus({ preventScroll: true });
    },
  };
  draw();
  return ctx;
}
