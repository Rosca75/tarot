// The deal: packets fly from the dealer to each player in turn, one card at a time goes to the
// dog, then the human's cards turn over in a wave.
import { animate, wait } from '../../fx/anim.js';
import { play } from '../../fx/sound.js';
import { miniBack } from './cards.js';

const PACKET = { 3: 4, 4: 3, 5: 3 };
const STEP = 62;    // ms between two packets
const FLIGHT = 300;

const middle = (r) => [r.left + r.width / 2, r.top + r.height / 2];

/** A small packet of backs from one rectangle to another. */
function packet(fx, from, to, count, delay, scope) {
  const [x0, y0] = middle(from);
  const [x1, y1] = middle(to);
  const el = document.createElement('div');
  el.className = 'tb-packet';
  el.append(...Array.from({ length: count }, (_, i) => miniBack({ style: { left: `${i * 4}px`, top: `${i * -1}px` } })));
  fx.append(el);
  const at = (x, y, turn) => `translate(${x}px, ${y}px) translate(-50%, -50%) rotate(${turn}deg)`;
  return animate(el, [
    { transform: at(x0, y0, 0), opacity: 0 }, { transform: at(x0, y0, 0), opacity: 1, offset: 0.05 },
    { transform: at(x1, y1, 170), opacity: 1 },
  ], { duration: FLIGHT, delay, fill: 'both', scope }).then(() => el.remove());
}

/** The order of the deal: which seat gets the n-th packet, and when a card goes to the dog. */
export function dealOrder(players, dealer, handSize, dogSize) {
  const size = PACKET[players];
  const rounds = handSize / size;
  const order = [];
  let dog = dogSize;
  for (let round = 0; round < rounds; round += 1) {
    for (let i = 1; i <= players; i += 1) {
      order.push({ seat: (dealer + i) % players, count: size, round });
      // Never the last card to the dog; spread over the first rounds, as at a real table.
      if (dog > 0 && !(round === rounds - 1 && i === players) && order.length % 2 === 0) { order.push({ seat: -1, count: 1 }); dog -= 1; }
    }
  }
  while (dog-- > 0) order.splice(order.length - 1, 0, { seat: -1, count: 1 });
  return order;
}

export async function dealCards({ stage, view, scope }) {
  const { hand, seats, fx, dog } = stage;
  const from = seats[view.dealer].faceRect();
  const packets = dealOrder(view.config.players, view.dealer, view.hand.length || view.trick.total, view.dog.count);
  const size = PACKET[view.config.players];
  stage.renderHand(view, { faceDown: true });
  const mine = hand.ids().map((id) => hand.get(id));
  for (const c of mine) c.style.opacity = '0';
  for (const s of seats) s.setCount(0);
  dog.lay(view.dog.count);
  dog.el.style.opacity = '0';
  const dogRect = dog.el.getBoundingClientRect();
  try {
    await Promise.all(packets.map(async ({ seat, count, round }, i) => {
      const delay = i * STEP;
      const target = seat < 0 ? dogRect : seat === 0 ? hand.el.getBoundingClientRect() : seats[seat].faceRect();
      const flight = packet(fx, from, target, count, delay, scope);
      wait(delay, scope).then((ok) => { if (ok && i % 2 === 0) play('deal'); });
      await flight;
      if (seat > 0) seats[seat].setCount(seats[seat].count() + count);
      else if (seat < 0) dog.el.style.opacity = '1';
      else for (const c of mine.slice(round * size, (round + 1) * size)) c.style.opacity = '1';
    }));
    if (mine.length) play('flip');
    await Promise.all(mine.map(async (c, i) => {
      await wait(i * 18, scope);
      c.classList.remove('is-face-down');
    }));
    await wait(420, scope);
  } finally {
    for (const c of mine) { c.style.opacity = ''; c.classList.remove('is-face-down', 'has-back'); c.querySelector('.card-back')?.remove(); }
    dog.el.style.opacity = '';
  }
}
