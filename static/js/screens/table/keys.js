// Keyboard of the table: arrows move among the cards or the answers, Enter plays (the cards are
// buttons), H asks for a hint, Space skips a pause. Escape is handled by the router.
import { on } from '../../ui/dom.js';

export function bindKeys({ stage, game, actions, isDialogOpen }) {
  return on(document, 'keydown', (e) => {
    if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || isDialogOpen()) return;
    if (/^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName) && e.target.type !== 'checkbox') return;
    const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (step) {
      const s = stage();
      if (!s.prompt.move(step)) s.hand.move(step);
      e.preventDefault();
    } else if (e.key.toLowerCase() === 'h') {
      actions.hint();
      e.preventDefault();
    } else if (e.key === ' ' && !e.target.closest?.('button, input')) {
      game.skip();
      e.preventDefault();
    }
  });
}
