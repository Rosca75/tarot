// Number formatting, interpolation, plurals and language switching.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  t, tn, has, setLanguage, getLanguage, onLanguageChange, formatHalf, formatScore,
} from '../../static/js/i18n/index.js';

test('half-points use the decimal separator of the language', () => {
  for (const [lang, expected] of [['fr', '41,5'], ['de', '41,5'], ['es', '41,5'], ['en', '41.5']]) {
    setLanguage(lang);
    assert.equal(formatHalf(83), expected);
    assert.equal(formatHalf(82), '41');
    assert.equal(formatHalf(0), '0');
    assert.equal(formatHalf(-1), lang === 'en' ? '\u22120.5' : '\u22120,5');
  }
});

test('scores are signed with a true minus', () => {
  setLanguage('fr');
  assert.equal(formatScore(52), '+52');
  assert.equal(formatScore(-26), '\u221226');
  assert.equal(formatScore(0), '0');
});

test('interpolation, language change and listeners', () => {
  setLanguage('en');
  const seen = [];
  const off = onLanguageChange((l) => seen.push(l));
  assert.equal(t('card.of', { rank: 'Queen', suit: 'hearts' }), 'Queen of hearts');
  setLanguage('de-DE');
  assert.equal(getLanguage(), 'de');
  assert.equal(t('card.of', { rank: 'Dame', suit: 'Herz' }), 'Herz Dame');
  assert.equal(t('card.trump', {}), 'Trumpf {n}');
  setLanguage('de');
  off();
  setLanguage('xx');
  assert.equal(getLanguage(), 'en');
  assert.deepEqual(seen, ['de']);
});

test('a missing key warns once and returns the key', (ctx) => {
  const warn = ctx.mock.method(console, 'warn', () => {});
  setLanguage('fr');
  assert.equal(has('nope.nothing'), false);
  const missing = ['nope', 'nothing'].join('.');
  assert.equal(t(missing), missing);
  assert.equal(t(missing), missing);
  assert.equal(warn.mock.callCount(), 1);
});

test('plural forms: French counts 0 as singular, the others do not', (ctx) => {
  ctx.mock.method(console, 'warn', () => {});
  const base = ['zz', 'n'].join('.');
  setLanguage('fr');
  assert.equal(tn(base, 0), `${base}.one`);
  assert.equal(tn(base, 2), `${base}.other`);
  setLanguage('en');
  assert.equal(tn(base, 0), `${base}.other`);
  assert.equal(tn(base, 1), `${base}.one`);
});
