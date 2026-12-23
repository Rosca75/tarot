// The lessons must teach the real rules: every expected answer is recomputed here with a small
// implementation written from docs/03-RULES.md, independent from the Go engine and from the lessons.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { LESSONS, LESSON_IDS, lessonById, nextLesson } from '../../static/js/screens/learn/lessons/index.js';
import { discardRefusal, expectedPlay, judge, judgeDiscard, seatsOf } from '../../static/js/screens/learn/judge.js';
import { halfPoints } from '../../static/js/screens/learn/stage.js';
import { TARGETS } from '../../static/js/screens/learn/boards.js';

// ---- the rules, once more ------------------------------------------------------------------
const suit = (card) => (card === 'EX' ? 'E' : card[0]);
const rank = (card) => (card === 'EX' ? 0 : Number(card.slice(1)));
const isOudler = (card) => ['T1', 'T21', 'EX'].includes(card);
const isCard = (card) => card === 'EX' || (/^T([1-9]|1\d|2[01])$/.test(card)) || /^[SHDC]([1-9]|1[0-4])$/.test(card);
const half = (card) => {
  if (isOudler(card)) return 9;
  return suit(card) === 'T' ? 1 : ({ 14: 9, 13: 7, 12: 5, 11: 3 }[rank(card)] || 1);
};
const total = (cards) => cards.reduce((sum, card) => sum + half(card), 0);
const ledSuit = (cards) => suit(cards.find((card) => card !== 'EX') || 'EX');
const topTrump = (cards) => Math.max(0, ...cards.filter((card) => suit(card) === 'T').map(rank));

/** Cards of `hand` that may be played after `table` (cards in the order of play). */
function legal(hand, table, bannedLead) {
  const led = ledSuit(table);
  if (led === 'E') {
    const free = hand.filter((card) => !bannedLead || suit(card) !== suit(bannedLead) || card === bannedLead);
    return free.length ? free : hand;
  }
  const excuse = hand.filter((card) => card === 'EX');
  const same = hand.filter((card) => suit(card) === led);
  if (led !== 'T' && same.length) return [...excuse, ...same];
  const trumps = hand.filter((card) => suit(card) === 'T');
  if (!trumps.length) return hand;
  const above = trumps.filter((card) => rank(card) > topTrump(table));
  return [...excuse, ...(above.length ? above : trumps)];
}

/** Index of the winning card (the Excuse never wins here). */
function winner(cards) {
  const led = ledSuit(cards);
  const force = (card) => (suit(card) === 'T' ? 100 + rank(card) : suit(card) === led ? rank(card) : 0);
  return cards.reduce((best, card, i) => (force(card) > force(cards[best]) ? i : best), 0);
}

const NEED = [56, 51, 41, 36];
const TIMES = { petite: 1, garde: 2, gardeSans: 4, gardeContre: 6 };
const perDefender = ({ bid, oudlers, points }) => {
  const diff = points - NEED[oudlers];
  return Math.sign(diff || 1) * (25 + Math.abs(diff)) * TIMES[bid];
};

// ---- helpers ---------------------------------------------------------------------------------
const sorted = (cards) => [...cards].sort();
const cardsOf = (plays = []) => plays.map(([, card]) => card);
const ALL = LESSONS.flatMap((lesson) => lesson.steps.map((step) => ({ lesson, step, at: `${lesson.id}.${step.id}` })));
const step = (lesson, id) => lessonById(lesson).steps.find((s) => s.id === id);

const LANGS = ['fr', 'en', 'de', 'es'];
const dict = {};
for (const lang of LANGS) dict[lang] = (await import(`../../static/js/i18n/${lang}/lessons.js`)).default;

/** Checks that a reason token tells the truth about an illegal card, or is about a legal one. */
function checkReason(at, token, card, hand, table) {
  const allowed = legal(hand, table).includes(card);
  if (!token.startsWith('@')) return allowed;
  assert.ok(!allowed, `${at}: ${card} is legal but the reason says it is refused`);
  const [name, param] = token.slice(1).split(':');
  const has = (s) => hand.some((c) => suit(c) === s);
  const led = ledSuit(table);
  if (name === 'follow') assert.ok(param === led && has(led) && suit(card) !== led, `${at}: ${card} ${token}`);
  else if (name === 'trump') assert.ok(param === led && !has(led) && has('T') && suit(card) !== 'T', `${at}: ${card} ${token}`);
  else if (name === 'over') assert.ok(suit(card) === 'T' && Number(param) === topTrump(table) && rank(card) < Number(param), `${at}: ${card} ${token}`);
  else if (name === 'trumpLed') assert.ok(led === 'T' && has('T') && suit(card) !== 'T', `${at}: ${card} ${token}`);
  else assert.fail(`${at}: unknown reason ${token}`);
  return allowed;
}

// ---- tests -----------------------------------------------------------------------------------
test('the path has twelve lessons with unique ids', () => {
  assert.equal(LESSONS.length, 12);
  assert.equal(new Set(LESSON_IDS).size, 12);
  assert.equal(nextLesson([]).id, 'deck');
  assert.equal(nextLesson(['deck', 'follow']).id, 'tricks');
  assert.equal(nextLesson(LESSON_IDS), null);
  for (const lesson of LESSONS) assert.equal(new Set(lesson.steps.map((s) => s.id)).size, lesson.steps.length, lesson.id);
});

test('cards exist, are never doubled in a picture, and hands are laid out like at the table', () => {
  const ORDER = 'ETSHCD';
  const place = (card) => ORDER.indexOf(suit(card)) * 100 - rank(card);
  for (const { step: s, at } of ALL) {
    const v = s.view || {};
    const groups = [[...cardsOf(v.trick || v.table), ...(v.hand || [])], v.cards, v.fan, v.rows?.flat(), v.dog, v.pairs?.flat(), s.cards, s.hand,
      s.hands && Object.values(s.hands).flat()].filter(Boolean);
    for (const cards of groups) {
      assert.deepEqual(cards.filter((card) => !isCard(card)), [], at);
      assert.equal(new Set(cards).size, cards.length, `${at}: a card appears twice`);
    }
    for (const hand of [v.hand, s.hand].filter(Boolean)) {
      assert.deepEqual(hand, [...hand].sort((a, b) => place(a) - place(b)), `${at}: order of the hand`);
    }
  }
});

test('around the table everyone plays in turn, and the player is next when the hand is shown', () => {
  for (const { step: s, at } of ALL) {
    const plays = s.view?.trick || s.view?.table;
    if (!plays?.length) continue;
    plays.forEach(([seat], i) => assert.equal(seat, (plays[0][0] + i) % 4, at));
    if (s.view.hand) assert.equal((plays[0][0] + plays.length) % 4, 0, `${at}: it is not the player's turn`);
    if (s.view.winner !== undefined) assert.equal(s.view.winner, plays[winner(cardsOf(plays))][0], at);
  }
});

test('"which card wins" agrees with the rules', () => {
  const list = ALL.filter(({ step: s }) => s.kind === 'pick' && s.from === 'trick');
  assert.ok(list.length >= 4);
  for (const { step: s, at } of list) {
    const cards = cardsOf(s.view.trick);
    assert.deepEqual(s.answer, [cards[winner(cards)]], at);
  }
});

test('"which cards may you play" agrees with the rules, and so do the reasons', () => {
  const list = ALL.filter(({ step: s }) => s.from === 'hand');
  assert.ok(list.length >= 12);
  for (const { step: s, at } of list) {
    const { hand, trick } = s.view;
    const table = cardsOf(trick);
    const allowed = legal(hand, table, s.called);
    if (s.kind === 'many') assert.deepEqual(sorted(s.answer), sorted(allowed), at);
    else for (const card of s.answer) assert.ok(allowed.includes(card), `${at}: ${card}`);
    if (!table.length) continue;
    for (const [card, token] of Object.entries(s.no)) {
      const isAllowed = checkReason(at, token, card, hand, table);
      if (s.kind === 'pick' && !token.startsWith('@')) assert.ok(isAllowed, `${at}: ${card} needs an "illegal" reason`);
    }
  }
  for (const { step: s, at } of ALL.filter(({ step: x }) => x.kind === 'show' && x.view.lit && x.view.trick)) {
    assert.deepEqual(sorted(s.view.lit), sorted(legal(s.view.hand, cardsOf(s.view.trick))), at);
  }
});

test('the single best card really does what the text says', () => {
  const wins = (s, card) => winner([...cardsOf(s.view.trick), card]) === s.view.trick.length;
  assert.deepEqual(step('follow', 'beat').view.hand.filter((c) => suit(c) === 'C' && wins(step('follow', 'beat'), c)), ['C14']);
  assert.ok(!step('follow', 'spare').view.hand.some((c) => wins(step('follow', 'spare'), c)));
  for (const s of [step('trumps', 'cheap'), step('oudlers', 'catch')]) {
    const good = legal(s.view.hand, cardsOf(s.view.trick)).filter((c) => wins(s, c));
    assert.equal(s.answer[0], good.sort((a, b) => rank(a) - rank(b))[0]);
  }
  assert.ok(half(step('oudlers', 'catch').view.trick[2][1]) === 9);
});

test('mini-hands: every play is legal, the winner leads the next trick, all cards are used', () => {
  for (const { step: s, at } of ALL.filter(({ step: x }) => x.kind === 'hand')) {
    const hands = Object.fromEntries(Object.entries(s.hands).map(([seat, cards]) => [seat, [...cards]]));
    let leader = s.tricks[0].leader;
    const won = [0, 0, 0, 0];
    const pile = [];
    s.tricks.forEach((trick, i) => {
      const where = `${at}.t${i + 1}`;
      assert.equal(trick.leader, leader, `${where}: wrong leader`);
      seatsOf(trick).forEach((seat, k) => {
        const card = trick.plays[k];
        const table = trick.plays.slice(0, k);
        assert.ok(hands[seat].includes(card), `${where}: seat ${seat} does not hold ${card}`);
        assert.ok(legal(hands[seat], table).includes(card), `${where}: ${card} is not legal`);
        if (seat === 0) {
          const others = hands[0].filter((c) => c !== card);
          assert.deepEqual(sorted(Object.keys(trick.no)), sorted(others), `${where}: a reason per other card`);
          for (const other of others) {
            const ok = checkReason(where, trick.no[other], other, hands[0], table);
            if (!trick.no[other].startsWith('@')) assert.ok(ok, `${where}: ${other}`);
          }
          assert.equal(expectedPlay(trick), card);
          assert.equal(judge(s, card, i).ok, true);
        }
        hands[seat] = hands[seat].filter((c) => c !== card);
      });
      leader = seatsOf(trick)[winner(trick.plays)];
      won[leader] += 1;
      if (leader === 0) pile.push(...trick.plays.filter((c) => c !== 'EX'));
      if (i === s.tricks.length - 1) assert.equal(trick.winner, leader, `${where}: winner`);
    });
    assert.ok(Object.values(hands).every((cards) => !cards.length), `${at}: cards left`);
    if (at === 'follow.game') assert.equal(won[0], 2);
    if (at === 'trumps.game') assert.equal(won[0], 3);
    if (at === 'first.game') {
      assert.equal(won[0], 3);
      // The Excuse comes back to its owner, who gives a half-point card for it.
      assert.equal(total(pile) + 9 - 1, s.points * 2);
      assert.ok(pile.includes('T1') && pile.includes('T21'));
    }
  }
});

test('counting: totals, pairs and the values shown on screen', () => {
  for (const s of ['S', 'H', 'D', 'C'].flatMap((x) => Array.from({ length: 14 }, (_, i) => `${x}${i + 1}`))
    .concat(Array.from({ length: 21 }, (_, i) => `T${i + 1}`), 'EX')) assert.equal(halfPoints(s), half(s), s);
  for (const { step: s, at } of ALL.filter(({ step: x }) => x.kind === 'count')) {
    assert.equal(total(s.cards), s.total * 2, at);
    assert.deepEqual(sorted(s.pairs.flat()), sorted(s.cards), at);
    for (const pair of s.pairs) assert.equal(total(pair) % 2, 0, `${at}: ${pair}`);
    assert.equal(judge(s, s.total).ok, true);
    assert.equal(judge(s, s.total - 1).why, '@low');
    assert.equal(judge(s, s.total + 1).why, '@high');
  }
  assert.deepEqual(step('points', 'pairs').view.pairs.map((pair) => total(pair) / 2), [5, 4, 3, 2, 1]);
  assert.equal(total(step('points', 'p1').view.pairs[0]) / 2, Number(step('points', 'p1').answer));
  assert.equal(91 - step('points', 'deck').view.gauge, Number(step('points', 'deck').answer));
});

test('oudlers, targets and scores', () => {
  assert.deepEqual(TARGETS, NEED);
  assert.match(readFileSync(new URL('../../docs/03-RULES.md', import.meta.url), 'utf8'), /56 \/ 51 \/ 41 \/ 36/);
  assert.deepEqual(sorted(step('oudlers', 'find').answer), sorted(step('oudlers', 'find').view.cards.filter(isOudler)));
  for (const id of ['quiz1', 'quiz2']) {
    const s = step('oudlers', id);
    assert.equal(Number(s.answer), NEED[s.view.cards.filter(isOudler).length], id);
  }
  assert.equal(step('oudlers', 'quiz3').answer, step('oudlers', 'quiz3').view.gauge >= NEED[1] ? 'yes' : 'no');
  for (const { step: s, at } of ALL.filter(({ step: x }) => x.deal)) {
    if (s.deal.perDefender) assert.equal(s.deal.perDefender, perDefender(s.deal), at);
    if (s.kind === 'choice') assert.equal(Number(s.answer), s.deal.gap || Math.abs(s.deal.perDefender), at);
    if (s.deal.gap) assert.equal(s.deal.gap, s.deal.points - NEED[s.deal.oudlers], at);
    if (s.view.sum) {
      const [, gap, times] = s.view.sum.map(([, value]) => value);
      assert.equal(Number(gap), Math.abs(s.deal.points - NEED[s.deal.oudlers]), at);
      assert.equal(times, `×${TIMES[s.deal.bid]}`, at);
    }
  }
});

test('taker, dog and discard', () => {
  const allowed = step('roles', 'allowed');
  const mayGo = (card) => !isOudler(card) && suit(card) !== 'T' && rank(card) !== 14;
  assert.deepEqual(sorted(allowed.answer), sorted(allowed.view.cards.filter(mayGo)));
  assert.equal(allowed.answer.length, 6);
  const s = step('roles', 'discard');
  assert.equal(s.hand.length, 24);
  for (const card of s.hand) assert.equal(discardRefusal(card) === null, mayGo(card), card);
  assert.ok(s.best.length === 6 && s.best.every(mayGo));
  assert.deepEqual(judgeDiscard(s, s.best), { ok: true, best: true });
  assert.deepEqual(judgeDiscard(s, ['C13', 'C7', 'C4', 'S3', 'S9', 'H6']), { ok: true, best: false });
  assert.equal(judgeDiscard(s, ['C13', 'C7', 'D11', 'D5', 'S9', 'H6']).ok, false);
  const { trick, winner: seat, taker } = step('roles', 'ally').view;
  assert.equal(step('roles', 'ally').answer, seat !== taker && trick.length === 4 ? 'yes' : 'no');
});

/** The usual way to weigh a hand of 18 cards (oudlers, trumps, honours, short suits). */
function strength(hand) {
  const trumps = hand.filter((card) => suit(card) === 'T');
  let points = trumps.length * 2 + trumps.filter((card) => rank(card) >= 16).length * 2;
  if (hand.includes('T21')) points += 10;
  if (hand.includes('EX')) points += 8;
  if (hand.includes('T1')) points += trumps.length >= 7 ? 9 : trumps.length === 6 ? 7 : trumps.length === 5 ? 5 : 0;
  for (const s of 'SHDC') {
    const ranks = hand.filter((card) => suit(card) === s).map(rank);
    if (ranks.includes(14)) points += ranks.includes(13) ? 10 : 6;
    else if (ranks.includes(13)) points += 3;
    points += (ranks.includes(12) ? 2 : 0) + (ranks.includes(11) ? 1 : 0);
    points += ranks.length === 0 ? 6 : ranks.length === 1 ? 3 : ranks.length >= 5 ? 5 : 0;
  }
  return points;
}

test('bidding: the advice fits the strength of the hands', () => {
  const advice = (hand) => { const p = strength(hand); return p < 40 ? 'pass' : p < 56 ? 'petite' : p < 71 ? 'garde' : 'more'; };
  for (const id of ['weak', 'medium', 'strong', 'look']) {
    const s = step('bids', id);
    assert.equal(s.view.hand.length, 18, id);
    if (s.answer) assert.equal(advice(s.view.hand), s.answer, `${id}: ${strength(s.view.hand)}`);
    else assert.notEqual(advice(s.view.hand), 'pass');
  }
  const { view, options, answer } = step('bids', 'higher');
  const order = Object.keys(TIMES);
  assert.deepEqual(options.filter((bid) => order.indexOf(bid) > order.indexOf(view.said[0][1])), [answer]);
  assert.deepEqual(step('bids', 'ladder').view.bids, order);
});

test('bonuses and variants', () => {
  const bout = step('scoring', 'bout');
  assert.equal(winner(cardsOf(bout.view.trick)), 0);
  assert.equal(bout.view.trick[0][1], 'T1');
  assert.equal(step('scoring', 'prize').view.hand.filter((card) => suit(card) === 'T').length, 10);
  assert.equal(Number(step('variants', 'tricks3').answer), (78 - 6) / 3);
  const call = step('variants', 'call');
  assert.equal(call.view.hand.length, 15);
  assert.deepEqual(call.answer, call.view.cards.filter((card) => !call.view.hand.includes(card)));
  assert.equal(step('variants', 'secret').view.hand.length, 15);
  const sort = step('deck', 'order');
  assert.deepEqual(sort.answer, [...sort.cards].sort((a, b) => rank(a) - rank(b)));
});

test('every wrong answer has its own explanation', () => {
  for (const { step: s, at } of ALL) {
    const wrong = {
      pick: () => (s.from === 'trick' ? cardsOf(s.view.trick) : s.view[s.from]),
      many: () => s.view[s.from], sort: () => s.cards.slice(0), choice: () => s.options,
    }[s.kind]?.().filter((x) => (s.kind === 'sort' ? x !== s.answer[0] : ![].concat(s.answer).includes(x)));
    if (!wrong) continue;
    assert.deepEqual(sorted(Object.keys(s.no)), sorted(wrong), at);
    for (const answer of wrong) assert.equal(judge(s, answer).ok, false, `${at}: ${answer}`);
  }
});

/** All the texts a step can show. */
function keysOf(lesson, s) {
  const p = `lesson.${lesson.id}.${s.id}`;
  const own = (base, no = {}) => Object.values(no).filter((token) => !token.startsWith('@')).map((token) => `${base}.no.${token}`);
  const keys = [p, ...own(p, s.no)];
  if (!['show', 'launch'].includes(s.kind)) keys.push(`${p}.ok`);
  if (s.kind === 'launch') keys.push(`${p}.button`);
  if (s.kind === 'discard') keys.push(`${p}.good`, `${p}.no.spread`);
  s.tricks?.forEach((trick, i) => keys.push(`${p}.t${i + 1}`, `${p}.t${i + 1}.ok`, ...own(`${p}.t${i + 1}`, trick.no)));
  for (const row of s.view?.list || (s.view?.prizes || []).map(([name]) => name)) keys.push(`${p}.row.${row}`);
  if (s.view?.sum && s.kind === 'show') keys.push(...s.view.sum.map(([name]) => `${p}.cap.${name}`));
  const common = ['yes', 'no', 'pass', 'petite', 'garde', 'gardeSans', 'you', 'colette', 'gaston'];
  for (const option of s.options || []) if (!/^\d+$/.test(option) && !common.includes(option)) keys.push(`${p}.opt.${option}`);
  return keys;
}

test('every text of the lessons exists and is used', () => {
  const used = new Set(LESSONS.flatMap((lesson) =>
    [`lesson.${lesson.id}.title`, `lesson.${lesson.id}.recap`, ...lesson.steps.flatMap((s) => keysOf(lesson, s))]));
  for (const lang of LANGS) {
    const present = Object.keys(dict[lang]).filter((key) => key.startsWith('lesson.'));
    assert.deepEqual([...used].filter((key) => !(key in dict[lang])), [], `${lang}: missing`);
    assert.deepEqual(present.filter((key) => !used.has(key)), [], `${lang}: unused`);
  }
  const shared = new Set(ALL.flatMap(({ step: s }) => [s.no, ...(s.tricks || []).map((trick) => trick.no)])
    .flatMap((no) => Object.values(no || {})).filter((token) => token.startsWith('@')).map((token) => token.slice(1).split(':')[0]));
  for (const name of [...shared, 'low', 'high']) assert.ok(`learn.why.${name}` in dict.fr, name);
});

test('no leftover learn.* text, balanced emphasis, tidy French spaces', () => {
  const dir = fileURLToPath(new URL('../../static/js/screens/learn/', import.meta.url));
  const code = readdirSync(dir, { recursive: true }).map(String).filter((f) => f.endsWith('.js')).map((f) => readFileSync(dir + f, 'utf8')).join('\n');
  const dynamic = ['learn.why.', 'learn.oudlers.', 'learn.role.', 'learn.opt.', 'learn.streets.'];
  for (const key of Object.keys(dict.fr).filter((k) => k.startsWith('learn.'))) {
    assert.ok(code.includes(`'${key}'`) || dynamic.some((prefix) => key.startsWith(prefix)), `${key} is never used`);
  }
  for (const lang of LANGS) {
    for (const [key, text] of Object.entries(dict[lang])) {
      assert.equal(text.split('*').length % 2, 1, `${lang} ${key}: unbalanced *`);
      assert.doesNotMatch(text, /'|"|\.\.\.| — | {2}/, `${lang} ${key}: typography`);
    }
  }
  for (const [key, text] of Object.entries(dict.fr)) assert.doesNotMatch(text, /[^\u202f?!][?!;]|[^\u00a0]:|« | »/, `fr ${key}: missing no-break space`);
});
