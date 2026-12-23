// One component per kind of step: (step, ctx) => void. See lessons/index.js for the data
// and makeContext() in ../lesson.js for what a component may use.
import { show, launch } from './show.js';
import { pick, many } from './pick.js';
import { sort } from './sort.js';
import { choice } from './choice.js';
import { count } from './count.js';
import { target } from './target.js';
import { discard } from './discard.js';
import { hand } from './hand.js';

export const KINDS = { show, launch, pick, many, sort, choice, count, target, discard, hand };
