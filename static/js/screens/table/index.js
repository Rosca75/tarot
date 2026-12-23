// The game table screen. params: {config} starts a match, {resume: true} reopens the saved one.
import { createCleanup } from '../../ui/dom.js';
import { t, onLanguageChange } from '../../i18n/index.js';
import { toast } from '../../ui/toast.js';
import { isDialogOpen } from '../../ui/dialog.js';
import { state, setState } from '../../state.js';
import { navigate } from '../../app.js';
import { createScope } from '../../fx/anim.js';
import { abandon, createController, openGame } from './controller.js';
import { createStage } from './stage.js';
import { bindKeys } from './keys.js';
import { openContract } from './contract.js';
import { openPause } from './pause.js';
import { showLastTrick, showScores } from './scores.js';

const FALLBACK = { players: 4, level: 2, deals: 5, coach: false };

let cleanup = null;
let table = null; // what onEscape needs from the mounted game

function leave() { navigate('menu'); }

/** The buttons of the table and of its panels. */
function createActions(game, getStage) {
  const refocus = () => getStage()?.refocus();
  const actions = {
    act: game.act, hint: game.hint, ready: game.ready, mustConfirm: game.mustConfirm, leave,
    nextDeal: () => game.act('nextDeal'),
    scores: () => showScores(game.view()).result.then(refocus),
    lastTrick: () => showLastTrick(game.view())?.result.then(refocus),
    contract: () => openContract(game.view()).result.then(refocus),
    menu: () => openPause(game.view, { leave, finish, over: game.over, closed: refocus }),
    playAgain: () => navigate('table', { config: { ...game.view().config } }),
  };
  async function finish() {
    const last = game.view();
    game.stop();
    try {
      await abandon();
      setState({ hasSave: false });
    } catch (err) {
      console.error('AbandonGame', err);
    }
    getStage().openPodium(last);
  }
  return actions;
}

export async function mount(root, params = {}) {
  cleanup = createCleanup();
  const tidy = cleanup;
  const scope = createScope();
  tidy.add(() => scope.cancel());
  let stage = null;
  const lost = () => { toast(t('table.noGame'), { tone: 'error' }); leave(); };
  const game = createController({ scope, onLost: lost, onLeave: leave });
  const actions = createActions(game, () => stage);
  const build = (view) => {
    stage?.destroy();
    stage = createStage(root, view, { actions, scope });
    return stage;
  };
  tidy.add(() => stage?.destroy());
  table = { menu: () => { if (stage) actions.menu(); } };

  const config = params.config || state.settings.lastConfig || FALLBACK;
  const first = await openGame(params.resume ? params : { config });
  if (scope.cancelled) return;
  if (first.error || !first.view.gameId) { lost(); return; }

  tidy.add(onLanguageChange(() => {
    if (!stage) return; // still waiting for the first view
    const kept = stage.memory();
    build(game.view());
    game.attach(stage);
    stage.recall(kept);
  }));
  tidy.on(root, 'click', (e) => { if (!e.target.closest('button:not(.card), input, a, .tb-overlay')) game.skip(); });
  tidy.add(bindKeys({ stage: () => stage, game, actions, isDialogOpen }));
  game.start(first, build).catch((err) => { console.error('table', err); if (!scope.cancelled) lost(); });
}

export function unmount() {
  table = null;
  cleanup?.run();
  cleanup = null;
}

export const onEscape = () => table?.menu();
