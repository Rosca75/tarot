// The sixteen court cards. Each suit is a family of Parisians with its own inks:
// spades work at night, hearts feed the city, diamonds make things, clubs keep gardens.

import { INKS } from './courts-kit.js';
import { spades } from './courts-spades.js';
import { hearts } from './courts-hearts.js';
import { diamonds } from './courts-diamonds.js';
import { clubs } from './courts-clubs.js';

const FAMILIES = {
  S: { colours: { bg: '#A9C0D3', line: INKS.night, road: INKS.enamel }, people: spades },
  H: { colours: { bg: '#F8BFAE', line: INKS.wine, road: INKS.red }, people: hearts },
  D: { colours: { bg: '#FFD688', line: INKS.enamel, road: INKS.orange }, people: diamonds },
  C: { colours: { bg: '#B4DBBE', line: INKS.pine, road: INKS.green }, people: clubs },
};

/** Upper half of a court card (rank 11..14) and the colours of its panel. */
export function courtArt(suit, rank) {
  const { colours, people } = FAMILIES[suit];
  return { half: people[rank - 11](), colours };
}
