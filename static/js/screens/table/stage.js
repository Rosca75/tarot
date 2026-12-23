// The table itself: builds every zone and draws a View on them. Nothing here talks to Go.
// Drawing the same view twice changes nothing, so it can be redrawn after any animation.
import { h, on } from '../../ui/dom.js';
import { t } from '../../i18n/index.js';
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
import { createResult } from './result.js';
import { createPodium } from './podium.js';

let coachOpen = true; // kept from one game to the next

export function createStage(root, view, { actions, scope }) {
  prepareCards(root);
  const { players, coach: withCoach } = view.config;
  const stage = { scope, view, hint: null };
  stage.seats = PLACES[players].map((place, seat) => createSeat(seat, place));
  stage.trick = createTrick();
  stage.dog = createDog();
  stage.shout = createShout();
  stage.fx = h('div', { class: 'tb-fx' });
  stage.hand = createHand({ onPick: (id) => clickCard(id), layer: stage.fx });
  const redraw = () => renderHand(stage.view);
  const prompt = createPrompt({ act: actions.act, hand: stage.hand, redraw });
  stage.prompt = prompt;
  const hud = createHud({ ...actions, toggleCoach: () => showCoach(!coachOpen) });
  const strip = createStrip(stage.seats[0], actions);
  const coach = withCoach ? createCoach({ hint: actions.hint, place: (answer) => { prompt.current?.suggest(answer); } }) : null;
  stage.coach = coach;
  const zone = h('div', { class: 'tb-zone' }, scenery(), stage.seats.slice(1).map((s) => s.el), stage.dog.el, stage.trick.el, prompt.el, stage.shout.el);
  const table = h('div', { class: ['tb', `is-${players}p`] }, hud.el, zone, coach?.el, strip.el, stage.hand.el, stage.fx);
  root.replaceChildren(table);

  let selected = null; // card waiting for its second click
  let panel = null;    // result or podium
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

  function clickCard(id) {
    const v = stage.view;
    if (v.awaiting === 'discard') { prompt.current?.pick(id); return; }
    if (v.awaiting !== 'play' || !actions.ready()) return; // not our turn: the click only skips a pause
    if (!v.legalCards.includes(id)) {
      play('error');
      stage.hand.refuse(id, t(`error.${v.blockedReason || 'unknown'}`)); // i18n: error.*
      return;
    }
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
    const picks = v.awaiting === 'discard' && chooser?.picks ? chooser.picks : [];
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
    coach?.render(v, !['none', 'nextDeal', 'gameOver'].includes(v.awaiting));
  }

  /** Seats, trick, dog and bars, without the questions asked to the player. */
  function renderTable(v) {
    stage.view = v;
    closePanel();
    for (const s of stage.seats) s.render(v);
    stage.trick.render(v, t('table.trick', { n: v.trick.number, total: v.trick.total }));
    stage.dog.render(v);
    renderBars(v);
  }

  function closePanel() { panel?.el.remove(); panel = null; table.classList.remove('has-panel'); }

  function openPanel(next, fresh) {
    closePanel();
    panel = next;
    table.append(panel.el);
    table.classList.add('has-panel');
    if (fresh) panel.animateIn(stage.scope);
    panel.focus();
  }

  function openResult(v, { fresh = false } = {}) {
    if (panel?.result === v.result) return;
    stage.view = v;
    openPanel(Object.assign(createResult(v, { ...actions, podium: () => openPodium(v) }), { result: v.result }), fresh);
    if (fresh) play(v.result.scores[0] > 0 ? 'win' : 'lose');
  }

  const openPodium = (v) => openPanel(createPodium(v, actions), true);

  /** Draws everything a view says. */
  function render(v) {
    const changed = v.version !== stage.drawn;
    stage.drawn = v.version;
    if (changed) { selected = null; stage.hint = null; }
    const done = (v.awaiting === 'nextDeal' || v.awaiting === 'gameOver') && v.result;
    if (done && panel) { stage.view = v; for (const s of stage.seats) s.render(v); renderBars(v); return; }
    renderTable(v);
    prompt.render(v);
    renderHand(v);
    if (done) openResult(v);
  }

  /** Shows what the coach advises, on the cards or buttons concerned. */
  function suggest(hint) {
    stage.hint = hint;
    if (coach && !coachOpen) showCoach(true); // the reasons are in the panel
    if (hint.kind !== 'discard') prompt.current?.suggest(hint);
    if (hint.kind === 'play' && hint.card) stage.hand.focus(hint.card);
    renderHand(stage.view);
  }

  /** The answer has been given: no question, no lit cards, while the table moves on. */
  function settle() {
    prompt.reset();
    strip.quiet();
    stage.hand.rest();
  }

  Object.assign(stage, { el: table, render, settle, renderTable, renderBars, renderHand, openResult, openPodium, suggest });
  // Focusing a card that sticks out below the window must not scroll the table.
  table.addEventListener('scroll', () => { table.scrollTop = 0; table.scrollLeft = 0; });
  stage.destroy = on(window, 'resize', resize);
  showCoach(coachOpen);
  return stage;
}
