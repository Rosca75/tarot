// The end of a trick: the captured Petit gets its moment, the Excuse goes back to its owner
// against a small card, the rest slides to the winner.
import { t } from '../../i18n/index.js';
import { animate, flyTo } from '../../fx/anim.js';
import { play } from '../../fx/sound.js';
import { miniBack, seatName } from './cards.js';
import { sayText } from './say.js';

const find = (events, type) => events.find((e) => e.type === type);

function petitText(view, ev) {
  if (ev.seat === 0) return t('table.shout.petit.me', { from: seatName(view, ev.from) });
  if (ev.from === 0) return t('table.shout.petit.mine', { name: seatName(view, ev.seat) });
  return t('table.shout.petit.text', { name: seatName(view, ev.seat), from: seatName(view, ev.from) });
}

/** The Petit shivers, grows and turns red before leaving with the enemy. */
async function captured({ stage, view, scope, pace }, ev) {
  const card = stage.trick.all().find((c) => c.dataset.card === 'T1');
  if (!card) return;
  play('petitCaught');
  card.classList.add('is-caught');
  stage.seats[ev.from].say(sayText('petitLost'), { scope: stage.scope, hold: 2200 });
  stage.seats[ev.from].setMood(view.seats[ev.from].character, 'sad');
  stage.seats[ev.seat].setMood(view.seats[ev.seat].character, 'happy');
  animate(card, [0, -7, 7, -6, 6, -3, 0].map((r) => ({ rotate: `${r}deg` })), { duration: 520, scope });
  await stage.shout.during({
    word: t('table.shout.petit'), text: petitText(view, ev), tone: 'awning', scope,
  }, 1500, pace);
}

const leave = (card, rect, scope, delay = 0) => flyTo(card, rect, { duration: 380, delay, easing: 'cubic-bezier(.5,0,.7,.4)', scope })
  .then(() => { card.style.visibility = 'hidden'; });

export async function trickWon(ctx, ev) {
  const { stage, view, events, scope } = ctx;
  const petit = find(events, 'petitCaptured');
  const kept = find(events, 'excuseKept');
  stage.trick.mark(ev.seat);
  if (petit) await captured(ctx, petit);
  const target = stage.seats[ev.seat].faceRect();
  const cards = stage.trick.all();
  play('collect');
  await Promise.all(cards.map((c, i) => {
    if (c.dataset.card === 'EX' && kept) return swapExcuse(ctx, c, kept.seat, ev.seat);
    return leave(c, target, scope, i * 28);
  }));
  stage.trick.clear();
  stage.seats[ev.seat].pulse();
  if (ev.points >= 14 && ev.seat !== 0 && !petit) stage.seats[ev.seat].say(sayText('fat'), { scope: stage.scope });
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
