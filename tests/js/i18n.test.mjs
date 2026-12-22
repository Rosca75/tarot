// Translation contract: the four languages have the same keys and {params}, no empty value,
// no key defined twice, and every key used in static/js exists.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const JS = fileURLToPath(new URL('../../static/js/', import.meta.url));
const LANGS = ['fr', 'en', 'de', 'es'];
const DOMAINS = ['common', 'menu', 'table', 'coach', 'lessons', 'rules'];
const REFERENCE = 'en';

const dicts = {};
for (const lang of LANGS) {
  dicts[lang] = {};
  for (const domain of DOMAINS) {
    dicts[lang][domain] = (await import(`../../static/js/i18n/${lang}/${domain}.js`)).default;
  }
}
const allKeys = new Set(DOMAINS.flatMap((d) => Object.keys(dicts[REFERENCE][d])));
const params = (text) => [...new Set(String(text).match(/\{\w+\}/g) || [])].sort().join(' ');

for (const domain of DOMAINS) {
  test(`${domain}: same keys and params in every language, no empty value`, () => {
    const problems = [];
    const ref = dicts[REFERENCE][domain];
    for (const lang of LANGS) {
      const dict = dicts[lang][domain];
      for (const key of Object.keys(ref)) {
        if (!(key in dict)) problems.push(`${lang}: missing ${key}`);
        else if (params(dict[key]) !== params(ref[key])) problems.push(`${lang}: params differ in ${key}`);
      }
      for (const [key, value] of Object.entries(dict)) {
        if (!(key in ref)) problems.push(`${lang}: orphan ${key} (not in ${REFERENCE})`);
        if (typeof value !== 'string' || !value.trim()) problems.push(`${lang}: empty ${key}`);
      }
    }
    assert.deepEqual(problems, []);
  });
}

test('no key is defined in two domains', () => {
  const seen = new Map();
  const doubles = [];
  for (const domain of DOMAINS) {
    for (const key of Object.keys(dicts[REFERENCE][domain])) {
      if (seen.has(key)) doubles.push(`${key}: ${seen.get(key)} and ${domain}`);
      seen.set(key, domain);
    }
  }
  assert.deepEqual(doubles, []);
});

test('every rule error code of the architecture doc has a message', () => {
  const doc = readFileSync(new URL('../../docs/01-ARCHITECTURE.md', import.meta.url), 'utf8');
  const codes = /\*RuleError\{Code string\}`: `([^`]+)`/.exec(doc)[1].split(',').map((c) => c.trim());
  assert.ok(codes.length >= 14);
  assert.deepEqual(codes.filter((c) => !allKeys.has(`error.${c}`)), []);
});

const sources = readdirSync(JS, { recursive: true })
  .map(String)
  .filter((f) => f.endsWith('.js') && !/^i18n[\\/]/.test(f))
  .map((f) => ({ file: f, code: readFileSync(JS + f, 'utf8') }));

// Keys used literally: t('a.b'), tn('a.b', n). A literal followed by "+" or a template with
// ${…} only fixes a prefix. Fully computed keys are declared with "// i18n: prefix.*".
function usages(code) {
  const found = [];
  const call = /(?<![\w$])(tn?)\(\s*(['"`])((?:\\.|(?!\2)[^\\\n])*)\2\s*(\+)?/g;
  for (const [, fn, quote, text, plus] of code.matchAll(call)) {
    const cut = quote === '`' ? text.indexOf('${') : -1;
    if (cut >= 0) found.push({ prefix: text.slice(0, cut) });
    else if (plus) found.push({ prefix: text });
    else if (fn === 'tn') found.push({ key: `${text}.one` }, { key: `${text}.other` });
    else found.push({ key: text });
  }
  for (const [, prefix] of code.matchAll(/\/\/\s*i18n:\s*([\w.-]+)\*/g)) found.push({ prefix });
  return found;
}

test('every key used in static/js exists', () => {
  const missing = [];
  const keys = [...allKeys];
  for (const { file, code } of sources) {
    for (const { key, prefix } of usages(code)) {
      if (key !== undefined && !allKeys.has(key)) missing.push(`${file}: ${key}`);
      if (prefix !== undefined && !keys.some((k) => k.startsWith(prefix))) missing.push(`${file}: ${prefix}*`);
    }
  }
  assert.deepEqual([...new Set(missing)], []);
});

test('the scanner sees literals, plurals, prefixes and declarations', () => {
  const code = "t('a.b'); tn('c', 2); t(`d.${x}`); t('e.' + y); // i18n: f.*\n format('no'); i18n.t('g')";
  assert.deepEqual(usages(code), [{ key: 'a.b' }, { key: 'c.one' }, { key: 'c.other' },
    { prefix: 'd.' }, { prefix: 'e.' }, { key: 'g' }, { prefix: 'f.' }]);
});
