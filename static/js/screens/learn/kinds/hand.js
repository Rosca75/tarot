// A few real tricks against three scripted opponents. Only the best card moves the play on:
// any other one gets its explanation and stays in the hand.
import { h } from '../../../ui/dom.js';
import { t } from '../../../i18n/index.js';
import { play } from '../../../fx/sound.js';
import { flyFrom, flyTo, wait } from '../../../fx/anim.js';
import { expectedPlay, judge, seatsOf } from '../judge.js';
import { cardEl, cardLine, shake } from '../cards.js';
import { roundTable } from '../stage.js';
import { enter } from './show.js';

const PACE = 520;

/** winner of trick i: whoever leads the next one; the last trick says it itself. */
const winnerOf = (step, i) => step.tricks[i + 1]?.leader ?? step.tricks[i].winner;

/** The middle of the table: cards fly in from their seat, then to the winner. */
function createFelt(step, scope) {
  const { el, spots } = roundTable();
  const seatEl = (seat) => el.querySelector(`.lseat-${seat}`);

  async function put(seat, id, from = seatEl(seat)) {
    const card = cardEl(id);
    spots[seat].replaceChildren(card);
    play('play');
    await flyFrom(card, from, { scope, duration: 300 });
  }

  return {
    el, put,
    /** Plays the scripted cards of the seats from..to (positions in the trick). False once the step is left. */
    async others(trick, from, to) {
      for (const [i, seat] of [...seatsOf(trick).entries()].slice(from, to)) {
        if (!(await wait(PACE, scope))) return false;
        await put(seat, trick.plays[i]);
      }
      return !scope.cancelled;
    },
    showWinner(at) { spots[winnerOf(step, at)].firstElementChild?.classList.add('is-winning'); },
    /** The Excuse goes back to whoever played it, the other cards to the winner. */
    async collect(at) {
      play('collect');
      await Promise.all(spots.map(({ firstElementChild: card }, seat) => flyTo(card,
        seatEl(card.dataset.card === 'EX' ? seat : winnerOf(step, at)), { scope, duration: 320 })));
      for (const spot of spots) spot.replaceChildren();
      return !scope.cancelled;
    },
  };
}

export function hand(step, ctx) {
  const felt = createFelt(step, ctx.scope);
  const label = h('span', { class: 'ltally num' });
  const cards = cardLine(step.hands[0], { overlap: true, onPick });
  const base = () => `${ctx.prefix}.t${at + 1}`;
  let at = -1;
  let open = false;   // true while a card of the player is expected

  ctx.stage.replaceChildren(felt.el, h('div', { class: 'lpart lmine' }, cards), label);
  ctx.stage.classList.add('has-hand');
  enter([cards], ctx.scope);
  ctx.onHelp(() => { if (open) suggest(cards, expectedPlay(step.tricks[at])); });
  ctx.say(ctx.text(), 'teach');
  ready(ctx, t('common.start'), next);

  async function next() {
    at += 1;
    const trick = step.tricks[at];
    ctx.actions([]);
    label.textContent = t('learn.trick', { n: at + 1, total: step.tricks.length });
    ctx.say(t(base()), 'point');
    if (!(await felt.others(trick, 0, seatsOf(trick).indexOf(0)))) return;
    open = true;
    if (!ctx.stage.contains(document.activeElement)) cards.firstElementChild?.focus({ preventScroll: true });
  }

  function onPick(card, el) {
    if (!open) return;
    const { ok, why } = judge(step, card, at);
    if (!ok) { el.classList.add('is-blocked'); shake(el); ctx.wrong(why, base()); return; }
    open = false;
    finishTrick(step.tricks[at], card, el);
  }

  async function finishTrick(trick, card, el) {
    const from = el.getBoundingClientRect();
    takeOut(cards, el);
    await felt.put(0, card, from);
    if (!(await felt.others(trick, seatsOf(trick).indexOf(0) + 1)) || !(await wait(PACE, ctx.scope))) return;
    felt.showWinner(at);
    ctx.right(t(`${base()}.ok`));
    ready(ctx, t('common.next'), collect);
  }

  async function collect() {
    ctx.actions([]);
    if (!(await felt.collect(at))) return;
    if (at === step.tricks.length - 1) ctx.done(ctx.text('.ok')); else next();
  }
}

/** One button to go on, already focused. */
function ready(ctx, label, onClick) {
  ctx.actions([{ id: 'go', label, onClick }]).find((el) => el.dataset.action === 'go').focus({ preventScroll: true });
}

const suggest = (cards, id) => cards.querySelector(`[data-card="${id}"]`).classList.add('is-suggested');

/** Removes a card from the hand; the others are fresh again for the next trick. */
function takeOut(cards, el) {
  el.remove();
  for (const other of cards.children) other.classList.remove('is-blocked', 'is-suggested');
  cards.style.setProperty('--n', String(Math.max(1, cards.children.length)));
}
