// The table itself: builds every zone and draws a View on them. Nothing here talks to Go.
// Drawing the same view twice changes nothing, so it can be redrawn after any animation.
import { h, on } from '../../ui/dom.js';
import { t } from '../../i18n/index.js';
import { isDialogOpen } from '../../ui/dialog.js';
import { play } from '../../fx/sound.js';
import { prepareCards } from './cards.js';
import { PLACES, applyMeasure, measure } from './layout.js';
import { scenery } from './scenery.js';
import { createSeat } from './seats.js';
import { createHand } from './hand.js';
import { createTrick } from './trick.js';
import { createDog } from './dog.js';
import { createShout } from './shout.js';
import { createHud, createStrip } from './hud.js';
import { createPrompt } from './prompt.js';
import { createCoach } from './coach.js';
import { createPanels } from './panels.js';
import { refusalText } from './status.js';

const RESTING = ['none', 'nextDeal', 'gameOver']; // the human has nothing to decide
let coachOpen = true; // kept from one game to the next

export function createStage(root, view, { actions, scope }) {
  prepareCards(root);
  const { players, coach: withCoach } = view.config;
  const stage = { scope, view, hint: null };
  stage.seats = PLACES[players].map((place, seat) => createSeat(seat, place));
  stage.trick = createTrick();
  stage.dog = createDog();
  stage.shout = createShout({ onShow: () => strip.quiet() });
  stage.fx = h('div', { class: 'tb-fx' });
  stage.hand = createHand({ onPick: (id) => clickCard(id) });
  const redraw = () => renderHand(stage.view);
  const prompt = createPrompt({ act: actions.act, hand: stage.hand, redraw, refuse });
  stage.prompt = prompt;
  const hud = createHud({ ...actions, toggleCoach: () => showCoach(!coachOpen) });
  const strip = createStrip(stage.seats[0], actions);
  const coach = withCoach ? createCoach({ hint: actions.hint, place: (answer) => { prompt.current?.suggest(answer); } }) : null;
  stage.coach = coach;
  const zone = h('div', { class: 'tb-zone' }, scenery(), stage.seats.slice(1).map((s) => s.el), stage.dog.el, stage.trick.el, prompt.el, stage.shout.el);
  const table = h('div', { class: ['tb', `is-${players}p`] }, hud.el, zone, coach?.el, strip.el, stage.hand.el, stage.fx);
  root.replaceChildren(table);
  const panels = createPanels(table, actions, scope, () => coach?.worst() || null);

  let selected = null; // card waiting for its second click
  let away = [];       // cards of a discard already sent: they are not in the hand any more
  let cardW = 100;

  function resize() {
    const m = measure({ width: root.clientWidth || innerWidth, height: root.clientHeight || innerHeight, players, coach: Boolean(coach) && coachOpen });
    applyMeasure(root, m);
    cardW = m.hand;
    renderHand(stage.view);
  }

  function showCoach(open) {
    coachOpen = open;
    table.classList.toggle('has-coach', Boolean(coach) && open);
    if (coach) coach.el.hidden = !open;
    resize();
    renderBars(stage.view);
  }

  function refuse(id, text) {
    play('error');
    stage.hand.refuse(id);
    strip.refuse(text);
  }

  function clickCard(id) {
    const v = stage.view;
    if (v.awaiting === 'discard') { strip.calm(); prompt.current?.pick(id); return; } // a good card ends the refusal
    if (v.awaiting !== 'play' || !actions.ready()) return; // not our turn: the click only skips a pause
    if (!v.legalCards.includes(id)) { refuse(id, refusalText(v)); return; }
    strip.calm();
    if (actions.mustConfirm() && selected !== id) {
      selected = id;
      play('select');
      renderHand(v);
      return;
    }
    selected = null;
    actions.act('play', id, prompt.current?.level || '');
  }

  /** The hand alone; during the discard the chosen cards have left it. */
  function renderHand(v, { faceDown = false } = {}) {
    const chooser = prompt.current;
    const picks = v.awaiting === 'discard' && chooser?.picks ? chooser.picks : away;
    const legal = v.awaiting === 'play' ? new Set(v.legalCards) : v.awaiting === 'discard' && v.discard ? new Set(v.discard.allowed) : null;
    const advice = stage.hint?.kind === v.awaiting ? stage.hint : null;
    stage.hand.render({
      cards: v.hand.filter((id) => !picks.includes(id)), width: cardW, legal, faceDown,
      selected: new Set(selected ? [selected] : []), suggested: new Set(advice?.kind === 'play' && advice.card ? [advice.card] : []),
    });
  }

  function renderBars(v) {
    hud.render(v, Boolean(coach) && coachOpen);
    strip.render(v, Boolean(coach) && coachOpen);
    coach?.render(v, !RESTING.includes(v.awaiting));
  }

  const renderSeats = (v) => { for (const s of stage.seats) s.render(v); };

  /** Seats, trick, dog and bars, without the questions asked to the player. */
  function renderTable(v) {
    stage.view = v;
    panels.close();
    renderSeats(v);
    stage.trick.render(v, t('table.trick', { n: v.trick.number, total: v.trick.total }));
    stage.dog.render(v);
    renderBars(v);
  }

  function openResult(v, options) { stage.view = v; panels.result(v, options); }

  /** Draws everything a view says. */
  function render(v) {
    const changed = v.version !== stage.drawn;
    stage.drawn = v.version;
    away = [];
    if (changed) { selected = null; stage.hint = null; }
    const done = (v.awaiting === 'nextDeal' || v.awaiting === 'gameOver') && v.result;
    if (done && panels.kind) { stage.view = v; renderSeats(v); renderBars(v); return; }
    renderTable(v);
    prompt.render(v);
    renderHand(v);
    if (done) openResult(v);
  }

  /** Shows what the coach advises, on the cards or buttons concerned. */
  function suggest(hint, { quietly = false } = {}) {
    stage.hint = hint;
    if (coach && !coachOpen && !quietly) showCoach(true); // the reasons are in the panel
    if (hint.kind !== 'discard') prompt.current?.suggest(hint);
    if (hint.kind === 'play' && hint.card && !quietly) stage.hand.focus(hint.card);
    renderHand(stage.view);
  }

  /** The answer has been given: no question, no lit cards, while the table moves on. */
  function settle(played) {
    away = prompt.current?.picks || [];
    prompt.reset();
    strip.quiet();
    coach?.wait();
    stage.hand.rest(played);
  }

  /** Gives the keyboard to what the player has to answer, once no dialog covers the table. */
  function refocus() {
    if (isDialogOpen() || table.contains(document.activeElement)) return;
    if (!panels.focus() && !prompt.focus() && ['play', 'discard'].includes(stage.view.awaiting)) stage.hand.focus();
  }

  /** What only the screen knows, handed to the next stage when the language changes. */
  const memory = () => ({ podium: panels.kind === 'podium' ? panels.view : null, choice: prompt.current?.save?.(), hint: stage.hint, selected, coach: coach?.memory() });
  function recall(kept) {
    selected = kept.selected;
    if (kept.hint) suggest(kept.hint, { quietly: true });
    if (kept.choice !== undefined) prompt.current?.load?.(kept.choice);
    if (kept.coach) coach?.recall(kept.coach);
    if (kept.podium) panels.podium(kept.podium, { fresh: false });
    renderHand(stage.view);
  }

  Object.assign(stage, { el: table, render, settle, renderTable, renderSeats, renderBars, renderHand, openResult, openPodium: panels.podium, suggest, refocus, memory, recall });
  // Focusing a card that sticks out below the window must not scroll the table.
  table.addEventListener('scroll', () => { table.scrollTop = 0; table.scrollLeft = 0; });
  stage.destroy = on(window, 'resize', resize);
  showCoach(coachOpen);
  return stage;
}
