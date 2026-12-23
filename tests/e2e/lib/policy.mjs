// How the automatic player decides, from a View only. Shared by the clicking driver and by the
// seed search, so that a seed found through the API gives the same game on screen.
export function bidOf(view) {
  return view.legalBids.includes('garde') ? 'garde' : 'pass';
}

export const callOf = (view) => view.callable.find((c) => !view.hand.includes(c)) || view.callable[0];

export function discardOf(view) {
  const { allowed, count } = view.discard;
  const trump = (c) => c[0] === 'T';
  return [...allowed.filter((c) => !trump(c)), ...allowed.filter(trump)].slice(0, count);
}
