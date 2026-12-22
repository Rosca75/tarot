import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  characterSvg, characterIds, characterNames, moods, mouseFull, mousePoses,
} from '../../static/js/characters/index.js';

const OPPONENTS = ['gaston', 'colette', 'marcel', 'odette', 'lucien', 'simone', 'hector', 'fleur'];
const ALL = [...OPPONENTS, 'you', 'mouse'];

// Minimal well-formedness check: every tag is closed in order, attributes unique and quoted.
function assertWellFormed(svg) {
  const open = [];
  const tags = svg.match(/<[^>]*>/g);
  assert.equal(svg.replace(/<[^>]*>/g, ''), '', 'no stray text');
  for (const tag of tags) {
    const [, close, name, rest, selfClose] = tag.match(/^<(\/?)([a-zA-Z]+)((?:\s+[\w:-]+="[^"<]*")*)\s*(\/?)>$/) || [];
    assert.ok(name, `malformed tag ${tag}`);
    const names = [...rest.matchAll(/([\w:-]+)="/g)].map((m) => m[1]);
    assert.equal(new Set(names).size, names.length, `duplicate attribute in ${tag}`);
    if (close) assert.equal(open.pop(), name, `unbalanced ${tag}`);
    else if (!selfClose) open.push(name);
  }
  assert.deepEqual(open, []);
  assert.doesNotMatch(svg, /undefined|NaN|null|\[object/);
}

test('opponent list and names', () => {
  assert.deepEqual([...characterIds], OPPONENTS);
  for (const id of [...OPPONENTS, 'mouse']) assert.ok(characterNames[id], id);
});

test('every character draws four distinct well-formed moods', () => {
  assert.deepEqual([...moods], ['idle', 'happy', 'sad', 'thinking']);
  for (const id of ALL) {
    const drawings = moods.map((mood) => characterSvg(id, mood));
    for (const svg of drawings) {
      assertWellFormed(svg);
      assert.match(svg, /^<svg [^>]*viewBox="0 0 120 120"/);
      assert.match(svg, /class="ch-eyes"/);
    }
    assert.equal(new Set(drawings.map((s) => s.replace(/ch-clip-\d+/g, ''))).size, 4, id);
  }
});

test('clip ids are unique per call and referenced', () => {
  const ids = [characterSvg('colette'), characterSvg('colette')].map((svg) => {
    const id = svg.match(/<clipPath id="([^"]+)"/)[1];
    assert.ok(svg.includes(`url(#${id})`));
    return id;
  });
  assert.notEqual(ids[0], ids[1]);
});

test('unknown id and mood fall back safely', () => {
  assert.match(characterSvg('nobody'), /class="ch ch-you ch-mood-idle"/);
  assert.match(characterSvg('toString', 'angry'), /class="ch ch-you ch-mood-idle"/);
});

test('mascot poses', () => {
  assert.deepEqual([...mousePoses], ['wave', 'point', 'think', 'cheer', 'oops', 'teach']);
  const drawings = mousePoses.map((pose) => mouseFull(pose));
  for (const svg of drawings) {
    assertWellFormed(svg);
    assert.match(svg, /viewBox="0 0 200 240"/);
    assert.match(svg, /class="ch-tail"/);
  }
  assert.equal(new Set(drawings).size, mousePoses.length);
  assert.match(mouseFull('dance'), /ch-pose-wave/);
});
