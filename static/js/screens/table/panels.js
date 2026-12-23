// What covers the table at the end of a deal or of the match: the result, then the ranking.
import { play } from '../../fx/sound.js';
import { isDialogOpen } from '../../ui/dialog.js';
import { createResult } from './result.js';
import { createPodium } from './podium.js';

/** host: the table element; worst(): the costliest choice of the deal, for the coach's words. */
export function createPanels(host, actions, scope, worst) {
  let panel = null; // { el, kind, view, animateIn, focus }

  function close() {
    panel?.el.remove();
    panel = null;
    host.classList.remove('has-panel');
  }

  /** Never takes the keyboard from a dialog: the stage calls it again once the dialog is closed. */
  function focus() {
    if (!panel || isDialogOpen()) return false;
    panel.focus();
    return true;
  }

  function open(kind, view, next, fresh) {
    close();
    panel = Object.assign(next, { kind, view });
    host.append(panel.el);
    host.classList.add('has-panel');
    if (fresh) panel.animateIn(scope);
    focus();
  }

  function result(view, { fresh = false } = {}) {
    if (panel?.view.result === view.result) return;
    open('result', view, createResult(view, { ...actions, podium: () => podium(view) }, worst()), fresh);
    if (fresh) play(view.result.scores[0] > 0 ? 'win' : 'lose');
  }


  function podium(view, { fresh = true } = {}) { open('podium', view, createPodium(view, actions), fresh); }

  return {
    close, focus, result, podium,
    get kind() { return panel?.kind || ''; },
    get view() { return panel?.view || null; },
  };
}
