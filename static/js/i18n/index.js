// Translations. Each language has one flat object per domain; they are merged here.
// t(key, params) interpolates {name}; tn(key, count) picks key.one or key.other.
import frCommon from './fr/common.js';
import frMenu from './fr/menu.js';
import frTable from './fr/table.js';
import frCoach from './fr/coach.js';
import frLessons from './fr/lessons.js';
import frRules from './fr/rules.js';
import enCommon from './en/common.js';
import enMenu from './en/menu.js';
import enTable from './en/table.js';
import enCoach from './en/coach.js';
import enLessons from './en/lessons.js';
import enRules from './en/rules.js';
import deCommon from './de/common.js';
import deMenu from './de/menu.js';
import deTable from './de/table.js';
import deCoach from './de/coach.js';
import deLessons from './de/lessons.js';
import deRules from './de/rules.js';
import esCommon from './es/common.js';
import esMenu from './es/menu.js';
import esTable from './es/table.js';
import esCoach from './es/coach.js';
import esLessons from './es/lessons.js';
import esRules from './es/rules.js';

export const LANGUAGES = ['fr', 'en', 'de', 'es'];
const FALLBACK = 'en';
const MINUS = '\u2212';

const DICT = {
  fr: Object.assign({}, frCommon, frMenu, frTable, frCoach, frLessons, frRules),
  en: Object.assign({}, enCommon, enMenu, enTable, enCoach, enLessons, enRules),
  de: Object.assign({}, deCommon, deMenu, deTable, deCoach, deLessons, deRules),
  es: Object.assign({}, esCommon, esMenu, esTable, esCoach, esLessons, esRules),
};

let current = FALLBACK;
const listeners = new Set();
const warned = new Set();

export const getLanguage = () => current;

/** Accepts "fr", "fr-FR", "FR"...; unknown languages become English. */
export function setLanguage(lang) {
  const short = String(lang || '').slice(0, 2).toLowerCase();
  const next = LANGUAGES.includes(short) ? short : FALLBACK;
  if (typeof document !== 'undefined') document.documentElement.lang = next;
  if (next === current) return current;
  current = next;
  for (const fn of [...listeners]) {
    try { fn(current); } catch (err) { console.error('language listener', err); }
  }
  return current;
}

/** Calls fn(lang) after each language change; returns the unsubscribe function. */
export function onLanguageChange(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

const own = (lang, key) => Object.prototype.hasOwnProperty.call(DICT[lang], key);

/** True when the key can be translated (current language or English). */
export const has = (key) => own(current, key) || own(FALLBACK, key);

function lookup(key) {
  if (own(current, key)) return DICT[current][key];
  if (!warned.has(`${current}:${key}`)) {
    warned.add(`${current}:${key}`);
    console.warn(`i18n: missing key "${key}" (${current})`);
  }
  return own(FALLBACK, key) ? DICT[FALLBACK][key] : key;
}

export function t(key, params) {
  const text = lookup(key);
  if (!params) return text;
  return text.replace(/\{(\w+)\}/g, (all, name) =>
    (params[name] === undefined || params[name] === null ? all : String(params[name])));
}

/** Plural form of key for count; {count} is filled in automatically. */
export function tn(key, count, params) {
  const form = new Intl.PluralRules(current).select(count) === 'one' ? 'one' : 'other';
  return t(`${key}.${form}`, { count, ...params });
}

function plain(n) {
  const text = String(Math.abs(n));
  const local = current === 'en' ? text : text.replace('.', ',');
  return n < 0 ? MINUS + local : local;
}

/** Half-points to points: 83 -> "41,5" (fr, de, es) or "41.5" (en). */
export const formatHalf = (half) => plain(half / 2);

/** Signed score: "+52", "−26" (true minus sign), "0". */
export const formatScore = (n) => (n > 0 ? `+${plain(n)}` : plain(n));
