// The parts of the table that can be checked without a browser: geometry of the trick, sides,
// what Pixel says after a move, and the score told in words.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { setLanguage, t } from '../../static/js/i18n/index.js';
import { SPOTS, measure } from '../../static/js/screens/table/layout.js';
import { ours } from '../../static/js/screens/table/sides.js';
import { feedbackLines, phaseText } from '../../static/js/screens/table/advice.js';
import { scoreStory } from '../../static/js/screens/table/result-coach.js';
import { sameAction } from '../../static/js/screens/table/controller.js';

test('no card of a trick covers the index of another one', () => {
  for (const [players, spots] of Object.entries(SPOTS)) {
    spots.forEach(([x, y], i) => spots.forEach(([a, b], j) => {
      if (i !== j) assert.ok(Math.abs(x - a) >= 1 || Math.abs(y - b) >= 1.8, `${players} players: seats ${i} and ${j} overlap`);
    }));
  }
});

test('the trick stays inside the table at every size', () => {
  for (const [width, height] of [[900, 600], [1024, 700], [1280, 900], [1920, 1080], [2560, 1440]]) {
    for (const players of [3, 4, 5]) for (const coach of [false, true]) {
      const m = measure({ width, height, players, coach });
      const at = `${players} players at ${width}x${height}, coach ${coach}`;
      for (const [x, y] of SPOTS[players]) {
        const reach = (Math.abs(x) * (Math.abs(x) > 1 ? m.spread : 1) + 0.5) * m.trick;
        assert.ok(reach < m.zoneW / 2 - 20, `${at}: a card leaves the side`);
        assert.ok(m.centreY + (y - 0.9) * m.trick >= 0, `${at}: a card leaves the top`);
        assert.ok(m.centreY + (y + 0.9) * m.trick <= m.zoneH + 2, `${at}: a card goes under the hand`);
      }
    }
  }
});

test('with five players the plates leave the index of the outer cards visible', () => {
  for (const [width, height] of [[1024, 700], [1180, 740], [1280, 720], [1280, 900], [1920, 1080]]) for (const coach of [false, true]) {
    const m = measure({ width, height, players: 5, coach });
    const edge = m.zoneW / 2 - (Math.max(...SPOTS[5].map((s) => s[0])) * m.spread + 0.5) * m.trick; // left edge of the left card
    assert.ok(edge >= m.face + 80, `${width}x${height}, coach ${coach}: ${edge} px for a plate`);
  }
});

test('sides: known only when Go has given the roles', () => {
  const view = (taker, ...roles) => ({ taker, seats: roles.map((role) => ({ role })) });
  assert.equal(ours(view(1, 'defender', 'taker', 'defender', 'defender'), 2), true);
  assert.equal(ours(view(1, 'defender', 'taker', 'defender', 'defender'), 1), false);
  assert.equal(ours(view(0, 'taker', 'unknown', 'unknown', 'unknown', 'unknown'), 3), null);
  assert.equal(ours(view(2, 'partner', 'defender', 'taker', 'defender', 'defender'), 2), true);
});

test('after a mistake Pixel speaks in the past and does not praise the card just played', () => {
  setLanguage('en');
  const best = { kind: 'play', card: 'T10', reasons: [{ code: 'winsSure', params: {} }] };
  const f = {
    kind: 'play', verdict: 'mistake', best,
    reasons: [{ code: 'trumpTooHigh', params: { best: 'T10' } }, { code: 'winsSure', params: {} }, { code: 'cost', params: { points: 6 } }],
  };
  const lines = feedbackLines(f, { hand: [], trick: { plays: [] } });
  assert.equal(lines.length, 3);
  assert.equal(lines[1], t('table.coach.did.play', { card: 'Trump 10' }));
  assert.ok(!lines.includes(t('coach.reason.winsSure')));
});

test('praise is for moves found alone: following the hint is recognised', () => {
  assert.ok(sameAction({ kind: 'discard', cards: ['H2', 'S3'], chelem: false }, 'discard', [['S3', 'H2'], false]));
  assert.ok(!sameAction({ kind: 'discard', cards: ['H2', 'S3'] }, 'discard', [['S3', 'H4'], false]));
  assert.ok(sameAction({ kind: 'play', card: 'T1' }, 'play', ['T1']));
  assert.ok(!sameAction({ kind: 'play', card: 'T1' }, 'play', ['T2']));
  assert.ok(!sameAction(null, 'bid', ['pass']));
});

test('the panel tells the human what to do on their turn, and their role otherwise', () => {
  setLanguage('en');
  const view = (over) => ({ phase: 'playing', awaiting: 'play', taker: 0, iAmPartner: false, trick: { plays: [] }, ...over });
  assert.equal(phaseText(view({ phase: 'calling' })), t('coach.phase.calling.call'));
  assert.equal(phaseText(view({ phase: 'calling', taker: 2 })), t('table.coach.phase.call'));
  assert.equal(phaseText(view({})), t('coach.phase.playing.lead'));
  assert.equal(phaseText(view({ trick: { plays: [{}] } })), t('coach.phase.playing.follow'));
  assert.equal(phaseText(view({ awaiting: 'none', taker: 1 })), t('table.coach.phase.defence'));
});

test('the score in words adds up', () => {
  setLanguage('en');
  const r = { oudlers: ['T21', 'EX', 'T1'], target: 72, points: 70, diff: 1, made: false, base: 26, multiplier: 2, perDefender: -52, petitAuBout: 0, poignees: [], chelem: { points: 0 }, scores: [52, -156, 52, 52] };
  const text = scoreStory(r, null).join(' ');
  for (const part of ['36 points', 'made 35', '1 point short', '(25 + 1) × 2 = 52', 'gets 52']) assert.ok(text.includes(part), `${part}: ${text}`);
  assert.equal(scoreStory(r, { trick: 3, best: { card: 'T10' }, points: 8 }).length, 3);
});
