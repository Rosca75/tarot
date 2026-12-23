// The game loop. While Go waits for nobody (view.awaiting === 'none') it asks for the next
// step, shows the events one by one, then redraws the table from the view. One call at a time,
// and no animation can stop the game: errors are logged and the view is drawn anyway.
import { api } from '../../api.js';
import { state, setState } from '../../state.js';
import { t, has } from '../../i18n/index.js';
import { toast } from '../../ui/toast.js';
import { storageNotice } from '../../ui/storage.js';
import { isDialogOpen, openDialog } from '../../ui/dialog.js';
import { createScope, wait } from '../../fx/anim.js';
import { play } from '../../fx/sound.js';
import { HANDLERS } from './events.js';

const EVENT_LIMIT = 15000; // an animation that hangs is abandoned after this long
const METHODS = { bid: 'Bid', call: 'Call', discard: 'Discard', announce: 'Announce', play: 'Play', nextDeal: 'NextDeal' };

// Shared by successive games: the last call of the previous one must finish first.
let line = Promise.resolve();
function call(method, ...args) {
  const next = line.then(() => api[method](...args));
  line = next.catch(() => {});
  return next;
}

/** How long the table rests before the next step, in ms at normal speed. */
export function restBefore(view) {
  switch (view.phase) {
    case 'none': return 250;
    case 'bidding': return 750;
    case 'calling': return 900;
    case 'discarding': return view.dog.location === 'table' ? 0 : 1100;
    case 'announcing': return 700;
    case 'trickDone': return view.config.coach ? 1400 : 1000;
    case 'playing': return 620;
    default: return 0;
  }
}

/** True if the player did exactly what the last hint said. */
export function sameAction(hint, kind, args) {
  if (!hint || hint.kind !== kind) return false;
  switch (kind) {
    case 'bid': return hint.bid === args[0];
    case 'announce': return Boolean(hint.chelem) === Boolean(args[0]);
    case 'discard': return [...(hint.cards || [])].sort().join() === [...args[0]].sort().join() && Boolean(hint.chelem) === Boolean(args[1]);
    default: return hint.card === args[0];
  }
}

/** onLost: there is no game any more; onLeave: the player goes back to the menu. */
export function createController({ scope, onLost, onLeave }) {
  let stage = null;
  let view = null;
  let step = null;      // scope of the pause or animation in progress, cancelled to skip it
  let busy = true;      // true while something is being played on the table
  let ended = false;    // the match was closed by its player; the table only shows the ranking
  const gone = () => scope.cancelled || ended;

  /** Runs fn with its own scope, so that a click can cut it short without touching the rest. */
  async function part(fn) {
    const mine = createScope();
    const off = scope.onCancel(() => mine.cancel());
    step = mine;
    try {
      return await fn(mine, (ms) => wait(ms, mine));
    } finally {
      off();
      if (step === mine) step = null;
    }
  }

  const skip = () => { step?.cancel(); };

  /** Resolves when no dialog covers the table. */
  async function awake() {
    while (!gone() && isDialogOpen()) await new Promise((r) => { setTimeout(r, 90); });
  }

  async function show(event, update) {
    const handler = HANDLERS[event.type];
    if (!handler || gone()) return;
    let guard = 0;
    try {
      await part((mine, pace) => Promise.race([
        handler({ stage, view: update.view, events: update.events, scope: mine, pace }, event),
        new Promise((r) => { guard = setTimeout(() => { mine.cancel(); r(); }, EVENT_LIMIT); }),
      ]));
    } catch (err) {
      console.error(`event ${event.type}`, err);
    } finally {
      clearTimeout(guard);
    }
  }

  /** Plays the events of an update, then draws its view. A dialog stops everything at once. */
  async function apply(update) {
    if ('unsaved' in update) storageNotice(!update.unsaved);
    for (const event of update.events || []) {
      await awake();
      await show(event, update);
    }
    await awake();
    if (gone()) return;
    view = update.view;
    setState({ view });
    try {
      stage.render(view);
    } catch (err) {
      console.error('render', err);
    }
  }

  /** Something went wrong: say it, then trust what Go says the situation is. */
  async function resync(code) {
    toast(t(has(`error.${code}`) ? `error.${code}` : 'error.unknown'), { tone: 'error' }); // i18n: error.*
    const fresh = await call('GetView');
    if (gone()) return;
    if (!fresh?.gameId) { onLost(); return; }
    await apply({ events: [], view: fresh });
  }

  async function advance() {
    const rest = part((mine, pace) => pace(restBefore(view)));
    const update = await call('Advance');
    await rest;
    await awake();
    if (gone()) return;
    if (update.error) await resync(update.error);
    else await apply(update);
  }

  /** Goes on until the human has something to do. Two failures in a row ask what to do. */
  async function run() {
    let failures = 0;
    busy = true;
    while (!gone() && view.awaiting === 'none') {
      await awake();
      if (gone()) return;
      try {
        await advance();
        failures = 0;
      } catch (err) {
        console.error('Advance', err);
        failures += 1;
        if (failures < 3) await wait(500, scope);
        else { await askRetry(); failures = 0; }
      }
    }
    busy = false;
  }

  async function askRetry() {
    const again = await openDialog({
      title: t('table.lost.title'), content: t('table.lost.text'), dismissible: false,
      actions: [{ label: t('common.menu'), value: false, variant: 'secondary' }, { label: t('common.retry'), value: true, variant: 'primary', autofocus: true }],
    }).result;
    if (!again && !gone()) onLeave();
  }

  /** An answer that did not get through: ask Go where we are, and the player if Go is silent. */
  async function recover() {
    try {
      await resync('unknown');
    } catch (err) {
      console.error('GetView', err);
      await askRetry();
      if (!gone()) stage.render(view); // the question is back on the table
    }
  }

  /** An action of the human. Ignored while the table is moving, so a double click plays once. */
  async function act(kind, ...args) {
    if (busy || gone() || view.awaiting !== kind) return;
    busy = true;
    const advised = sameAction(stage.hint, kind, args);
    if (kind !== 'nextDeal') stage.settle(args[0]);
    try {
      const update = await call(METHODS[kind], ...args);
      if (gone()) return;
      if (update.error) { play('error'); await resync(update.error); } else {
        stage.coach?.showFeedback(update.feedback, update.view, { advised });
        await apply(update);
      }
    } catch (err) {
      console.error(kind, err);
      if (!gone()) await recover();
    }
    await run();
  }

  async function hint() {
    if (busy || !view.config.coach || ['none', 'nextDeal', 'gameOver'].includes(view.awaiting)) return;
    const asked = view.version;
    try {
      const answer = await call('Hint');
      if (gone() || view.version !== asked) return;
      play('select');
      stage.suggest(answer);
      stage.coach?.showHint(answer, view);
    } catch (err) {
      console.error('Hint', err);
      toast(t('error.unknown'), { tone: 'error' });
    }
  }

  return {
    /** Starts from the answer to NewGame or ResumeGame. */
    async start(first, makeStage) {
      view = first.view;
      setState({ view });
      stage = makeStage(view);
      stage.renderTable(view);
      await apply(first);
      await run();
    },
    attach(next) { stage = next; stage.render(view); },
    act, hint, skip,
    stop() { ended = true; skip(); },
    /** The match is finished or was closed: nothing is saved any more. */
    over: () => ended || view.awaiting === 'gameOver',
    ready: () => !busy,
    view: () => view,
    mustConfirm: () => Boolean(state.settings.confirmPlay),
  };
}

export const openGame = (params) => (params.resume ? call('ResumeGame') : call('NewGame', params.config));
export const abandon = () => call('AbandonGame');
