// The end of a trick: the captured Petit gets its moment, what the trick is worth pops up, the
// Excuse goes back to its owner against a small card, the rest slides to the winner.
import { h } from '../../ui/dom.js';
import { t, formatHalf } from '../../i18n/index.js';
import { animate, flyTo } from '../../fx/anim.js';
import { play } from '../../fx/sound.js';
import { halfPoints, isOudler, miniBack, seatName } from './cards.js';
import { sayText } from './say.js';
import { ours, together } from './sides.js';

const RICH = 14; // half-points: from here on, a trick is worth a smile
const BEST = 38; // a very rich trick (three Kings and an oudler); only sets the pitch of the sound

const find = (events, type) => events.find((e) => e.type === type);

function petitText(view, ev) {
  if (ev.seat === 0) return t('table.shout.petit.me', { from: seatName(view, ev.from) });
  if (ev.from === 0) return t('table.shout.petit.mine', { name: seatName(view, ev.seat) });
  return t('table.shout.petit.text', { name: seatName(view, ev.seat), from: seatName(view, ev.from) });
}

const feel = ({ stage, view }, seat, mood, hold) => stage.seats[seat].feel(view.seats[seat].character, mood, hold, stage.scope);

/** The Petit leaves the trick for the middle of the table, then goes back to be swept away. */
async function captured(ctx, ev) {
  const { stage, view, scope, pace } = ctx;
  const card = stage.trick.all().find((c) => c.dataset.card === 'T1');
  if (!card) return;
  const lost = ours(view, ev.seat) === false;
  play(lost ? 'petitCaught' : 'gain');
  stage.seats[ev.from].say(sayText('petitLost'), { scope: stage.scope, hold: 2200 });
  feel(ctx, ev.from, 'sad', 2400);
  feel(ctx, ev.seat, 'happy', 2400);
  const rect = card.getBoundingClientRect();
  card.style.visibility = 'hidden';
  try {
    await stage.shout.during({
      word: t('table.shout.petit'), text: petitText(view, ev), tone: lost ? 'awning' : 'lamp', cards: ['T1'], from: { T1: rect }, scope,
    }, 1700, pace);
  } finally {
    card.style.visibility = '';
  }
}

const leave = (card, rect, scope, delay = 0) => flyTo(card, rect, { duration: 380, delay, easing: 'cubic-bezier(.5,0,.7,.4)', scope })
  .then(() => { card.style.visibility = 'hidden'; });

/** "+9,5" pops where the trick was, stays a moment, then follows the cards to the winner. */
async function gain({ stage, view, scope }, ev, target, cards) {
  const mine = ours(view, ev.seat);
  const el = h('div', { class: ['tb-gain num', mine === true ? 'is-ours' : '', mine === false ? 'is-theirs' : ''], 'aria-hidden': 'true' }, `+${formatHalf(ev.points)}`);
  const middle = stage.trick.el.getBoundingClientRect();
  const at = (x, y, scale) => `translate(${x}px, ${y}px) translate(-50%, -50%) scale(${scale})`;
  // Between the cards: with four players the centre is free, otherwise the top of it.
  const up = view.config.players === 4 ? 0 : (cards[0]?.offsetWidth || 0) * 0.75;
  const [x0, y0, x1, y1] = [middle.left, middle.top - up, target.left + target.width / 2, target.top + target.height / 2];
  stage.fx.append(el);
  await animate(el, [
    { transform: at(x0, y0, 0.3), opacity: 0 }, { transform: at(x0, y0, 1.25), opacity: 1, offset: 0.16 },
    { transform: at(x0, y0, 1), opacity: 1, offset: 0.24 }, { transform: at(x0, y0, 1), opacity: 1, offset: 0.62, easing: 'ease-in' },
    { transform: at(x1, y1, 0.6), opacity: 0.6 },
  ], { duration: 820, easing: 'linear', scope });
  el.remove();
}

/** Faces after a trick: a smile for a rich one, a sad look for a King lost to the other side. */
function react(ctx, ev, plays) {
  const { stage, view } = ctx;
  if (ev.points >= RICH) {
    feel(ctx, ev.seat, 'happy');
    if (ev.seat !== 0) stage.seats[ev.seat].say(sayText('fat'), { scope: stage.scope });
  }
  for (const { seat, card } of plays) {
    if (halfPoints(card) >= 9 && !isOudler(card) && together(view, seat, ev.seat) === false) feel(ctx, seat, 'sad');
  }
}

export async function trickWon(ctx, ev) {
  const { stage, view, events, scope } = ctx;
  const petit = find(events, 'petitCaptured');
  const kept = find(events, 'excuseKept');
  stage.trick.mark(ev.seat);
  if (petit) await captured(ctx, petit);
  const target = stage.seats[ev.seat].faceRect();
  const cards = stage.trick.all();
  play('collect', { value: Math.min(1, ev.points / BEST), mine: ours(view, ev.seat) === true });
  if (!petit) react(ctx, ev, view.lastTrick?.plays || []);
  const chip = gain(ctx, ev, target, cards);
  await Promise.all(cards.map((c, i) => {
    if (c.dataset.card === 'EX' && kept) return swapExcuse(ctx, c, kept.seat, ev.seat);
    return leave(c, target, scope, 170 + i * 28);
  }));
  stage.trick.clear();
  await chip;
  stage.seats[ev.seat].pulse();
}

/** The Excuse stays with its side: it flies home, and a half-point card goes the other way. */
async function swapExcuse({ stage, scope }, card, owner, winner) {
  card.classList.add('is-kept');
  const home = stage.seats[owner].faceRect();
  await leave(card, home, scope);
  if (owner === winner || scope.cancelled) return;
  const small = miniBack({ class: 'tb-swap' });
  stage.fx.append(small);
  const to = stage.seats[winner].faceRect();
  const at = (r) => `translate(${r.left + r.width / 2}px, ${r.top + r.height / 2}px) translate(-50%, -50%)`;
  await animate(small, [{ transform: at(home) }, { transform: at(to) }], { duration: 420, scope });
  small.remove();
}
