// Small sentences the players say when something happens to them. Several versions each, so
// that a long match does not repeat itself. The choice is only decoration.
import { t, has } from '../../i18n/index.js';

const turns = {};

/** Next version of a sentence: table.say.<topic>.1, .2, ... in turn. */
export function sayText(topic, params) {
  const n = (turns[topic] || 0) + 1;
  const key = has(`table.say.${topic}.${n}`) ? n : 1; // i18n: table.say.*
  turns[topic] = key;
  return t(`table.say.${topic}.${key}`, params);
}

export const bidText = (bid) => (bid === 'pass' ? sayText('pass') : t('table.say.bid', { bid: t(`bid.${bid}`) }));
