// The lessons, in order. Pure data: no DOM, no translation, so that node tests can check
// every expected answer against the rules (tests/js/lessons.test.mjs).
//
// lesson { id, trump: number of the trump that illustrates it on the map, steps }
// step   { id, kind, view, ... }; its texts are lesson.<lesson>.<step>[.ok|.no.<reason>|.opt.<option>]
//   show     Pixel explains `view`
//   pick     one card to click, `answer` lists every accepted card; `from`: trick, hand or cards
//   many     all the cards of `answer` to click
//   sort     `cards` to click from weakest to strongest (`answer`)
//   choice   `options` (numbers, yes/no, bids or lesson texts), one `answer`
//   count    points of `cards`; `pairs` is the grouping shown as help, `total` in points
//   target   click the oudlers until `goal` of them are taken
//   discard  click `size` cards of `hand`; see judgeDiscard() in ../judge.js
//   hand     a few tricks: `hands` by seat, `tricks` with the expected plays; seat 0 is the player
//   launch   Pixel explains, then the button opens the real table with `config`
// `no` gives the reason of each wrong answer; "@name:param" is an explanation shared by all lessons.
// Seats: 0 the player, 1 Colette (right), 2 Marcel (opposite), 3 Gaston (left).
import deck from './deck.js';
import tricks from './tricks.js';
import follow from './follow.js';
import trumps from './trumps.js';
import excuse from './excuse.js';
import oudlers from './oudlers.js';
import points from './points.js';
import roles from './roles.js';
import bids from './bids.js';
import scoring from './scoring.js';
import variants from './variants.js';
import first from './first.js';

export const LESSONS = [
  deck, tricks, follow, trumps, excuse, oudlers, points, roles, bids, scoring, variants, first,
];
export const LESSON_IDS = LESSONS.map((lesson) => lesson.id);

export const lessonById = (id) => LESSONS.find((lesson) => lesson.id === id) || null;

/** The first lesson not done yet, or null when the whole path has been walked. */
export const nextLesson = (done = []) => LESSONS.find((lesson) => !done.includes(lesson.id)) || null;
