// The panel in the middle of the table when the human has something to choose. It hosts one
// chooser at a time (auction, called king, discard, slam, handful) and redraws it only when
// the question changes, so a choice in progress is never lost.
import { h } from '../../ui/dom.js';
import { animate } from '../../fx/anim.js';
import { isDialogOpen } from '../../ui/dialog.js';
import { createBidding } from './ask-bid.js';
import { createCall } from './ask-call.js';
import { createDiscard } from './ask-discard.js';
import { createHandful, createSlam } from './ask-announce.js';

const CHOOSERS = { bid: createBidding, call: createCall, discard: createDiscard, announce: createSlam };

function chooserFor(view) {
  if (view.awaiting === 'play') return view.poignees.length ? createHandful : null;
  return CHOOSERS[view.awaiting] || null;
}

export function createPrompt(context) {
  const el = h('div', { class: 'tb-prompt', hidden: true });
  let key = '';
  let current = null;

  function render(view) {
    const make = chooserFor(view);
    const next = make ? `${view.gameId}/${view.version}` : '';
    if (next === key) return;
    key = next;
    current = make ? make(view, context) : null;
    el.replaceChildren(...(current ? [current.el] : []));
    el.hidden = !current;
    el.dataset.kind = current ? view.awaiting : '';
    if (!current) return;
    animate(current.el, [{ opacity: 0, transform: 'translateY(18px)' }, { opacity: 1, transform: 'none' }], 220);
    focus();
  }

  /** Never takes the keyboard from a dialog: the stage calls it again once the dialog is closed. */
  function focus() {
    if (!current?.focus || isDialogOpen()) return false;
    current.focus();
    return true;
  }

  /** Left and right arrows move among the choices. Returns false if the hand should move. */
  function move(step) {
    if (!current?.arrows) return false;
    const list = [...current.el.querySelectorAll('button:not([disabled])')];
    if (!list.length) return false;
    const at = list.indexOf(document.activeElement);
    list[at < 0 ? 0 : (at + step + list.length) % list.length].focus();
    return true;
  }

  return {
    el, render, move, focus,
    get current() { return current; },
    reset: () => { key = ''; current = null; el.hidden = true; el.replaceChildren(); },
  };
}
