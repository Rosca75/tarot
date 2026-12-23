// One animation per event sent by Go. Handlers only show what happened: whatever they do or
// fail to do, the stage is redrawn from the view afterwards.
import { t } from '../../i18n/index.js';
import { animate, confetti, flyFrom, flyTo } from '../../fx/anim.js';
import { play } from '../../fx/sound.js';
import { isTrump, nameOf, rankOf, seatName } from './cards.js';
import { dealCards } from './deal.js';
import { trickWon } from './trick-end.js';
import { bidText, sayText } from './say.js';
import { ours } from './sides.js';

const talk = ({ stage }, seat, text, options = {}) => stage.seats[seat].say(text, { scope: stage.scope, ...options });
const mood = ({ stage, view }, seat, name) => stage.seats[seat].setMood(view.seats[seat].character, name);

async function gameStart({ stage, scope }) {
  await Promise.all(stage.seats.map((s, i) => animate(s.el, [{ opacity: 0, scale: '.7' }, { opacity: 1, scale: '1' }],
    { duration: 300, delay: i * 90, fill: 'backwards', scope })));
}

async function deal(ctx) {
  // Dealer button and empty table. The bars and the coach say nothing of the new hand yet.
  ctx.stage.renderTable({ ...ctx.view, phase: 'none', awaiting: 'none', turn: -1 });
  await dealCards(ctx);
}

async function petitSec(ctx, { seat }) {
  play('petitCaught');
  mood(ctx, seat, 'sad');
  await ctx.stage.shout.during({
    word: t('table.shout.petitSec'), scope: ctx.scope,
    text: seat === 0 ? t('table.shout.petitSec.me') : t('table.shout.petitSec.text', { name: seatName(ctx.view, seat) }),
  }, 3200, ctx.pace);
}

async function bid(ctx, { seat, bid: name }) {
  if (name === 'pass') play('select'); else play('bid');
  // The answer is on the plate at once, and nobody else is thinking yet.
  ctx.stage.renderSeats({ ...ctx.view, phase: 'bidding', taker: -1, turn: -1 });
  talk(ctx, seat, bidText(name), { tone: name === 'pass' ? 'pass' : 'bid', hold: 1700 });
  await ctx.pace(name === 'pass' ? 420 : 700);
}

const calm = ({ stage, view }) => stage.renderSeats({ ...view, turn: -1 }); // roles, and nobody thinking

const allPass = (ctx) => ctx.stage.shout.during({ word: t('table.shout.allPass'), text: t('table.shout.allPass.text'), tone: 'porcelain', scope: ctx.scope }, 1900, ctx.pace);

async function contract(ctx, { seat, bid: name }) {
  calm(ctx);
  mood(ctx, seat, 'happy');
  ctx.stage.seats[seat].pulse();
  ctx.stage.renderBars(ctx.view); // the contract appears at the top at the same time
  await ctx.stage.shout.during({
    word: t('table.shout.bid', { bid: t(`bid.${name}`) }), scope: ctx.scope,
    text: seat === 0 ? t(`table.shout.taker.me.${name}`) : t(`table.shout.taker.${name}`, { name: seatName(ctx.view, seat) }), // i18n: table.shout.taker.*
  }, 1500, ctx.pace);
}

async function call(ctx, { seat, card }) {
  play('flip');
  calm(ctx);
  await ctx.stage.shout.during({
    text: seat === 0 ? t('table.shout.call.me', { card: nameOf(card) }) : t('table.shout.call', { name: seatName(ctx.view, seat), card: nameOf(card) }), cards: [card], scope: ctx.scope,
  }, 2000, ctx.pace);
}

async function dogReveal({ stage, view, scope, pace }, { cards }) {
  await stage.dog.reveal(cards, scope);
  await pace(view.config.coach ? 2600 : 1900);
}

async function dogTaken({ stage, view, scope }, { seat }) {
  const { dog, hand, seats } = stage;
  play('deal');
  if (seat !== 0) {
    await Promise.all(dog.items().map((c, i) => flyTo(c, seats[seat].rect(), { duration: 380, delay: i * 45, scope })));
  } else {
    const from = Object.fromEntries((view.dog.cards || []).map((id) => [id, dog.rectOf(id)]));
    stage.renderHand(view);
    dog.hide();
    await Promise.all(Object.entries(from).map(([id, rect], i) => flyFrom(hand.get(id)?.firstChild, rect, { duration: 460, delay: i * 60, scope })));
  }
  dog.hide();
}

async function discardDone({ stage, view, scope, pace }, { seat, trumps }) {
  play('collect');
  stage.seats[seat].pulse();
  if (!trumps?.length) {
    if (seat !== 0) await pace(350);
    return;
  }
  await stage.shout.during({ text: seat === 0 ? t('table.shout.trumpsAway.me') : t('table.shout.trumpsAway', { name: seatName(view, seat) }), cards: trumps, scope }, 2400, pace);
}

async function chelem(ctx, { seat }) {
  play('slam');
  mood(ctx, seat, 'happy');
  await ctx.stage.shout.during({ word: t('table.shout.slam'), text: seat === 0 ? t('table.shout.slam.me') : t('table.shout.slam.text', { name: seatName(ctx.view, seat) }), scope: ctx.scope }, 1900, ctx.pace);
}

async function poignee(ctx, { seat, level, cards }) {
  play('bid');
  mood(ctx, seat, 'happy');
  const kind = t(`rules.handful.${level}`); // i18n: rules.handful.*
  await ctx.stage.shout.during({
    text: seat === 0 ? t('table.shout.handful.me', { level: kind }) : t('table.shout.handful', { name: seatName(ctx.view, seat), level: kind }), cards, scope: ctx.scope,
  }, 3000, ctx.pace);
}

async function playCard({ stage, view, scope }, { seat, card }) {
  const from = seat === 0 ? stage.hand.rect(card) : stage.seats[seat].rect();
  const el = stage.trick.add(seat, card, view.config.players, seat === view.trick.leader);
  if (seat === 0) stage.renderHand(view);
  else stage.seats[seat].setCount(view.seats[seat].cardCount);
  play('play');
  await flyFrom(el, from, { duration: seat === 0 ? 280 : 360, scope });
  if (isTrump(card) && rankOf(card) >= 19 && !scope.cancelled) thump(stage, rankOf(card) === 21 ? 7 : 4);
}

/** A great trump makes the whole trick jump. Does not hold up the game. */
function thump(stage, height) {
  play('thump');
  animate(stage.trick.el, [0, height, -height / 2, height / 4, 0].map((y) => ({ transform: `translateY(${y}px)` })), { duration: 260, easing: 'ease-out' });
}

function partnerText(view, seat) {
  const taker = seatName(view, view.taker);
  if (seat === 0) return t('table.shout.partner.me', { taker });
  if (view.taker === 0) return t('table.shout.partner.mine', { name: seatName(view, seat) });
  return t('table.shout.partner.text', { name: seatName(view, seat), taker });
}

async function partnerRevealed(ctx, { seat }) {
  const { stage, view, scope, pace } = ctx;
  play('bid');
  calm(ctx); // the "?" turn into roles first
  for (const s of stage.seats) s.pop();
  mood(ctx, seat, 'happy');
  stage.seats[seat].pulse();
  stage.seats[view.taker].pulse();
  const { called } = view.contract;
  const played = stage.trick.all().find((c) => c.dataset.card === called);
  await stage.shout.during({
    word: t('table.shout.partner'), tone: ours(view, seat) ? 'lamp' : 'porcelain', text: partnerText(view, seat), scope,
    ...(played ? { cards: [called], from: { [called]: played.getBoundingClientRect() } } : {}),
  }, 2100, pace);
  if (seat !== 0) talk(ctx, seat, sayText('partner'), { hold: 2400 });
}

const excuseKept = (ctx, { seat }) => { if (seat !== 0) talk(ctx, seat, sayText('excuse')); };

async function petitAuBout(ctx, { seat }) {
  const lost = ours(ctx.view, seat) === false;
  play(lost ? 'petitCaught' : 'gain');
  mood(ctx, seat, 'happy');
  await ctx.stage.shout.during({ word: t('table.shout.petitAuBout'), tone: lost ? 'awning' : 'lamp', text: seat === 0 ? t('table.shout.petitAuBout.me') : t('table.shout.petitAuBout.text', { name: seatName(ctx.view, seat) }), scope: ctx.scope }, 1700, ctx.pace);
}

async function dealScored(ctx) {
  const r = ctx.view.result;
  if (!r) return;
  if (r.chelem.made) {
    play('slam');
    if (r.scores[0] > 0) confetti({ scope: ctx.stage.scope });
    await ctx.stage.shout.during({ word: t('table.shout.slam'), scope: ctx.scope }, 1600, ctx.pace);
  } else await ctx.pace(450);
  ctx.stage.openResult(ctx.view, { fresh: true });
}

export const HANDLERS = {
  gameStart, deal, petitSec, bid, allPass, contract, call, dogReveal, dogTaken, discardDone, chelem, poignee,
  play: playCard, partnerRevealed, trickWon, excuseKept, petitAuBout, dealScored,
};
