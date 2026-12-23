// One player around the table: portrait with moods, cards in hand, name, score, role, tricks,
// dealer button and speech bubble. The human has the same plate, without the fan of backs.
import { h } from '../../ui/dom.js';
import { t, tn, formatScore } from '../../i18n/index.js';
import { characterSvg } from '../../characters/index.js';
import { animate, wait } from '../../fx/anim.js';
import { miniBack, seatName } from './cards.js';

const DEALER = '<svg viewBox="0 0 24 24" aria-hidden="true"><g stroke="#1B2A4A" stroke-width="1.6" fill="#F4F8FA"><rect x="5" y="5.500" width="8" height="13" rx="1.500" transform="rotate(-14 9 12)"/><rect x="10" y="5.500" width="8" height="13" rx="1.500" transform="rotate(10 14 12)" fill="#2A5AB0"/></g></svg>';

export function createSeat(seat, place) {
  const face = h('div', { class: 'tb-face' });
  const fan = h('div', { class: 'tb-fan', 'aria-hidden': 'true' });
  const count = h('span', { class: 'tb-count num' });
  const dealer = h('span', { class: 'tb-dealer', html: DEALER, hidden: true });
  const name = h('span', { class: 'tb-name' });
  const score = h('span', { class: 'tb-score num' });
  const chips = h('div', { class: 'tb-chips' });
  const bubble = h('div', { class: 'tb-bubble', hidden: true });
  const portrait = h('div', { class: 'tb-portrait' }, face, seat ? fan : null, seat ? count : null, dealer);
  const plate = h('div', { class: 'tb-plate' }, h('div', { class: 'tb-id' }, name, score), chips);
  const el = h('section', { class: ['tb-seat', `at-${place}`], dataset: { seat: String(seat) } }, portrait, plate, bubble);
  let look = '';
  let held = -1;
  let speech = 0; // only the last sentence may hide the bubble
  let feeling = 0; // a passing mood, which a redraw must not wipe out
  let usual = null; // [character, mood] when no feeling is in the way

  function setMood(character, mood) {
    if (look === `${character}/${mood}`) return;
    look = `${character}/${mood}`;
    face.innerHTML = characterSvg(character, mood);
  }

  /** A mood for a moment (a rich trick won, a King lost), then back to the usual face. */
  function feel(character, mood, hold = 1300, scope = undefined) {
    feeling += 1;
    const mine = feeling;
    setMood(character, mood);
    wait(hold, scope).then(() => {
      if (mine !== feeling) return;
      feeling = 0;
      if (usual) setMood(...usual);
    });
  }

  /** Redraws the fan of backs with as many cards as the player really holds. */
  function setCount(n) {
    if (n === held || !seat) return;
    held = n;
    const spread = Math.min(8, 112 / Math.max(n, 1));
    fan.replaceChildren(...Array.from({ length: n }, (_, i) => miniBack({ style: { transform: `rotate(${((i - (n - 1) / 2) * spread).toFixed(1)}deg)` } })));
    count.textContent = String(n);
    count.hidden = !n;
    count.title = tn('table.cards', n);
  }

  /** Tricks won: a small pile of backs that grows, and their number. */
  function pile(n) {
    const backs = Array.from({ length: Math.min(n, 6) }, (_, i) => miniBack({ style: { left: `${i * 3}px` } }));
    return h('span', { class: 'tb-chip is-tricks', title: tn('table.tricks', n), 'aria-label': tn('table.tricks', n) },
      n ? h('span', { class: 'tb-pile', style: { '--n': String(backs.length) } }, backs) : null,
      h('span', { class: 'tb-tricks-full' }, tn('table.tricks', n)), h('span', { class: 'tb-tricks-short num' }, String(n)));
  }

  const chip = (tone, text, title) => h('span', { class: `tb-chip is-${tone}`, title: title || null }, text);

  function describe(s, view) {
    const list = [];
    if (view.phase === 'bidding' && s.bid) list.push(chip(s.bid === 'pass' ? 'pass' : 'bid', t(`bid.${s.bid}`))); // i18n: bid.*
    if (view.taker >= 0) {
      if (s.role !== 'unknown') list.push(chip(s.role, t(`role.${s.role}`))); // i18n: role.*
      else if (view.phase !== 'cancelled') list.push(chip('unknown', '?', t('role.unknown')));
      if (view.phase !== 'calling' && view.phase !== 'discarding') list.push(pile(s.tricks));
    }
    return list;
  }

  function render(view, { mood } = {}) {
    const s = view.seats[seat];
    const turn = view.turn === seat && view.awaiting !== 'nextDeal' && view.phase !== 'cancelled';
    name.textContent = seatName(view, seat);
    score.textContent = formatScore(s.score);
    score.title = t('common.score');
    score.classList.toggle('is-minus', s.score < 0);
    chips.replaceChildren(...describe(s, view));
    dealer.hidden = view.dealer !== seat || view.phase === 'none';
    dealer.title = t('table.dealer');
    el.dataset.role = view.taker >= 0 ? s.role : 'none';
    el.classList.toggle('is-turn', turn);
    setCount(s.cardCount);
    usual = [s.character, mood || (turn && !s.isHuman ? 'thinking' : 'idle')];
    if (!feeling) setMood(...usual);
  }

  /** A sentence in the bubble. Resolves at once: talking never slows the game down. */
  function say(text, { hold = 1500, tone = 'say', scope } = {}) {
    speech += 1;
    const mine = speech;
    bubble.className = `tb-bubble is-${tone}`;
    bubble.textContent = text;
    bubble.hidden = false;
    animate(bubble, [{ opacity: 0, scale: '.6' }, { opacity: 1, scale: '1.06', offset: 0.7 }, { opacity: 1, scale: '1' }], { duration: 240, scope });
    if (hold) wait(hold, scope).then(() => { if (mine === speech) bubble.hidden = true; });
  }

  const hush = () => { speech += 1; bubble.hidden = true; };
  /** The chips pop, to show that a role has just become known. */
  const pop = () => animate(chips, [{ scale: '.4', opacity: 0 }, { scale: '1.15', opacity: 1 }, { scale: '1', opacity: 1 }], 420);
  const pulse = () => animate(portrait, [{ scale: '1' }, { scale: '1.16' }, { scale: '1' }], 420);

  return {
    el, render, setMood, feel, setCount, say, hush, pulse, pop, portrait,
    count: () => held,
    rect: () => (seat ? fan : portrait).getBoundingClientRect(),
    faceRect: () => portrait.getBoundingClientRect(),
  };
}
