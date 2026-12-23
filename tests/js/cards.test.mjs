// The 78 cards and the back: well-formed SVG, ids that never clash, names, indexes.
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import {
  allCards, cardBack, cardMarkup, cardName, cardSvg, syncCardWords, parseCard, setIndexLetters,
} from '../../static/js/cards/index.js';
import { pipLayout } from '../../static/js/cards/pips.js';

const LETTERS = { fr: ['V', 'C', 'D', 'R'], en: ['J', 'C', 'Q', 'K'], de: ['B', 'C', 'D', 'K'], es: ['J', 'C', 'Q', 'R'] };
beforeEach(() => setIndexLetters(LETTERS.fr));

// Small strict XML reader: balanced tags, quoted and unique attributes, no stray text.
function checkXml(svg, name) {
  const stack = [];
  const tag = /<(\/?)([a-zA-Z][\w:-]*)((?:\s+[\w:-]+="[^"<]*")*)\s*(\/?)>|([^<]+)|(<)/g;
  let roots = 0;
  for (const [, close, tagName, attrs, selfClose, text, bad] of svg.matchAll(tag)) {
    assert.ok(!bad, `${name}: malformed tag near ${svg.slice(svg.lastIndexOf(bad) - 40).slice(0, 80)}`);
    if (text !== undefined) {
      if (text.trim()) assert.equal(stack.at(-1), 'text', `${name}: stray text "${text.trim().slice(0, 40)}"`);
      assert.ok(!/&(?!#\d+;|amp;|lt;|gt;|quot;|apos;)/.test(text), `${name}: unescaped &`);
      continue;
    }
    if (close) {
      assert.equal(stack.pop(), tagName, `${name}: </${tagName}> closes the wrong element`);
      continue;
    }
    const names = [...attrs.matchAll(/\s([\w:-]+)="/g)].map((m) => m[1]);
    assert.equal(new Set(names).size, names.length, `${name}: duplicate attribute in <${tagName}${attrs}>`);
    if (!stack.length) roots++;
    if (!selfClose) stack.push(tagName);
  }
  assert.deepEqual(stack, [], `${name}: unclosed elements`);
  assert.equal(roots, 1, `${name}: exactly one root`);
}

const PARAMS = { M: 2, L: 2, H: 1, V: 1, C: 6, S: 4, Q: 4, T: 2, A: 7, Z: 0 };

// Every path must have the right number of numbers after each command.
function checkPaths(svg, name) {
  for (const [, d] of svg.matchAll(/\sd="([^"]*)"/g)) {
    assert.match(d, /^\s*[Mm]/, `${name}: path starts with a move: ${d.slice(0, 60)}`);
    for (const [, command, args] of d.matchAll(/([A-Za-z])([^A-Za-z]*)/g)) {
      const size = PARAMS[command.toUpperCase()];
      const numbers = args.match(/[-+]?(?:\d+\.?\d*|\.\d+)/g) || [];
      assert.notEqual(size, undefined, `${name}: unknown command ${command} in ${d}`);
      if (size === 0) assert.equal(numbers.length, 0, `${name}: numbers after Z in ${d}`);
      else assert.ok(numbers.length > 0 && numbers.length % size === 0, `${name}: "${command}${args}" in ${d}`);
    }
  }
}

const idsOf = (svg) => [...svg.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]);
const refsOf = (svg) => [...svg.matchAll(/url\(#([^)]+)\)|href="#([^"]+)"/g)].map((m) => m[1] || m[2]);

test('there are 78 cards', () => {
  assert.equal(allCards().length, 78);
  assert.equal(new Set(allCards()).size, 78);
});

test('every card and the back are well-formed SVG in the 200 x 360 box', () => {
  const drawings = allCards().flatMap((id) => [[id, cardSvg(id)], [`${id} four colours`, cardSvg(id, { fourColours: true })]]);
  drawings.push(['back', cardBack()]);
  for (const [name, svg] of drawings) {
    assert.match(svg, /^<svg [^>]*viewBox="0 0 200 360"/, name);
    assert.ok(!/NaN|undefined|null|\[object/.test(svg), `${name}: broken value`);
    checkXml(svg, name);
    checkPaths(svg, name);
  }
});

test('ids are unique across a page, duplicated cards included, and references resolve', () => {
  const page = [...allCards(), ...allCards()].map((id) => cardSvg(id)).concat(cardBack(), cardBack());
  const seen = new Set();
  for (const svg of page) {
    const own = idsOf(svg);
    for (const id of own) {
      assert.ok(!seen.has(id), `id used twice: ${id}`);
      seen.add(id);
    }
    for (const ref of refsOf(svg)) assert.ok(own.includes(ref), `dangling reference ${ref}`);
  }
});

test('the sixteen courts are sixteen different drawings', () => {
  const courts = allCards().filter((id) => parseCard(id).kind === 'court');
  assert.equal(courts.length, 16);
  assert.equal(new Set(courts.map((id) => cardSvg(id).replace(/-k\d+/g, ''))).size, 16);
});

test('number cards carry their number of symbols, symmetric around the centre', () => {
  for (let rank = 1; rank <= 10; rank++) {
    const spots = pipLayout(rank);
    assert.equal(spots.length, rank);
    for (const [x, y] of spots) {
      if (rank === 7) continue; // the 7 is the classic exception
      assert.ok(spots.some(([a, b]) => Math.abs(a + x - 200) < 0.01 && Math.abs(b + y - 360) < 0.01), `rank ${rank} at ${x},${y}`);
    }
  }
});

test('parseCard', () => {
  assert.deepEqual(parseCard('H12'), { suit: 'H', rank: 12, kind: 'court' });
  assert.deepEqual(parseCard('C10'), { suit: 'C', rank: 10, kind: 'pip' });
  assert.deepEqual(parseCard('T21'), { suit: 'T', rank: 21, kind: 'trump' });
  assert.deepEqual(parseCard('EX'), { suit: null, rank: 0, kind: 'excuse' });
  for (const bad of ['', 'T22', 'S15', 'X3', 'S0', 'S01', 'constructor', undefined]) assert.equal(parseCard(bad), null, String(bad));
});

test('cardName asks for the documented keys', () => {
  const calls = [];
  const t = (key, params) => (calls.push([key, params]), key);
  cardName('D13', t);
  cardName('T7', t);
  cardName('EX', t);
  assert.deepEqual(calls, [
    ['card.rank.13', undefined], ['card.suit.D', undefined],
    ['card.of', { rank: 'card.rank.13', suit: 'card.suit.D' }],
    ['card.trump', { n: 7 }], ['card.excuse', undefined],
  ]);
  const fr = { 'card.of': '{rank} de {suit}', 'card.rank.14': 'Roi', 'card.suit.S': 'pique' };
  assert.equal(cardName('S14', (k, p = {}) => fr[k].replace(/\{(\w+)\}/g, (_, n) => p[n])), 'Roi de pique');
});

test('index letters follow the language, for cards already drawn too', () => {
  const plain = (id) => cardSvg(id).replace(/-k\d+/g, '');
  const french = plain('S14');
  assert.equal(plain('S14'), french);
  setIndexLetters(LETTERS.en);
  assert.notEqual(plain('S14'), french);
  for (const letters of Object.values(LETTERS)) {
    setIndexLetters(letters);
    for (const rank of [11, 12, 13, 14]) assert.ok(!cardSvg(`H${rank}`).includes('<text'), 'letters are drawn as outlines');
  }
  setIndexLetters(['V']); // ignored
  assert.ok(cardSvg('S14').length > 1000);
});

test('titles and the label of the Excuse are printed and escaped', () => {
  assert.match(cardSvg('EX', { label: 'Narr' }), />Narr<\/text>/);
  const svg = cardSvg('EX', { label: 'L\'"<b>&', title: 'a "b" <c>' });
  checkXml(svg, 'escaped');
  assert.match(svg, /role="img"/);
  assert.match(cardSvg('S1'), /aria-hidden="true"/);
});

test('four-colour mode gives each suit its own ink', () => {
  const ink = (suit, fourColours) => /<g fill="(#\w+)"/.exec(cardSvg(`${suit}5`, { fourColours }))[1];
  assert.equal(new Set(['S', 'H', 'D', 'C'].map((s) => ink(s, true))).size, 4);
  assert.equal(new Set(['S', 'H', 'D', 'C'].map((s) => ink(s, false))).size, 2);
});

test('cardMarkup builds the structure of cards.css', () => {
  assert.match(cardMarkup('S5', { states: 'is-legal' }), /^<div class="card is-legal" data-card="S5"><span class="card-inner"><span class="card-face card-front"><svg/);
  assert.ok(!cardMarkup('S5').includes('card-back'));
  assert.match(cardMarkup('S5', { faceDown: true }), /class="card has-back is-face-down".*card-front.*card-back/s);
  const hidden = cardMarkup(null);
  assert.match(hidden, /card-back/);
  assert.ok(!hidden.includes('data-card'));
});

test('the words printed on the cards follow the language', () => {
  const words = { fr: 'Excuse', es: 'Excusa', en: 'The Excuse' };
  for (const [lang, word] of Object.entries(words)) {
    syncCardWords((key) => (key === 'card.excuse' ? word : key));
    assert.ok(cardSvg('EX').includes(word.replace('The ', '')), lang);
    assert.ok(!cardSvg('EX').includes('The '), lang);
  }
});
