// From the data of a lesson to the text on screen.
// i18n: lesson.*
// i18n: learn.why.*
// i18n: learn.opt.*
import { t, has } from '../../i18n/index.js';
import { h } from '../../ui/dom.js';
import { cardName } from '../../cards/index.js';
import { characterNames } from '../../characters/index.js';

export const lessonTitle = (lesson) => t(`lesson.${lesson.id}.title`);
export const nameOf = (card) => cardName(card, t);

/** Names of the players sitting around the learning table, by seat. */
export const SEATS = ['you', 'colette', 'marcel', 'gaston'];
export const playerName = (id) => (id === 'you' ? t('learn.you') : characterNames[id]);

/** "*word*" in a translation is a new term: it becomes <strong>. */
export function rich(text) {
  return text.split('*').map((part, i) => (i % 2 ? h('strong', null, part) : part)).filter((part) => part !== '');
}

/** Explanation of a wrong answer. Token "own" → <prefix>.no.own; "@name:param" → learn.why.name. */
export function whyText(prefix, token) {
  if (!token?.startsWith('@')) return t(`${prefix}.no.${token}`);
  const [name, param] = token.slice(1).split(':');
  return t(`learn.why.${name}`, /^[SHDC]$/.test(param) ? { suit: t(`card.suit.${param}`) } : { n: param });
}

const BIDS = ['pass', 'petite', 'garde', 'gardeSans', 'gardeContre'];

/** Label of an answer: a number, a bid, a player, yes/no, or a text of the lesson. */
export function optionLabel(prefix, option) {
  if (/^\d+$/.test(option)) return option;
  if (has(`${prefix}.opt.${option}`)) return t(`${prefix}.opt.${option}`);
  if (BIDS.includes(option)) return t(`bid.${option}`);
  return SEATS.includes(option) ? playerName(option) : t(`learn.opt.${option}`);
}
