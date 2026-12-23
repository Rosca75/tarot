// Who plays with whom, as far as the human knows it (Go gives the roles). Only used to choose
// a tone: gold and a smile when something is good for the player's side, red when it is not.

const attacks = (view, seat) => view.seats[seat].role !== 'defender';

/** True if both seats are on the same side, false if they are not, null while nobody can tell. */
export function together(view, a, b) {
  if (a === b) return true;
  if (view.taker < 0 || view.seats[a].role === 'unknown' || view.seats[b].role === 'unknown') return null;
  return attacks(view, a) === attacks(view, b);
}

/** The same question about the human. */
export const ours = (view, seat) => together(view, 0, seat);
