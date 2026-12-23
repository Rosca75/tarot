// The score of a deal as docs/03-RULES.md describes it, for the calculator and the worked
// example of the rules screen only. Real games are always scored by Go (internal/tarot).
// Card points are passed in half-points, like everywhere else.

export const TARGETS = [112, 102, 82, 72];
export const MULTIPLIERS = { petite: 1, garde: 2, gardeSans: 4, gardeContre: 6 };
export const POIGNEE_POINTS = { simple: 20, double: 30, triple: 40 };
export const CHELEM_POINTS = { none: 0, made: 200, announced: 400, failed: -200, defence: -200 };

/**
 * input: {players, bid, oudlers 0..3, points (half-points), petit -1|0|1,
 *         poignees {simple, double, triple}, chelem, alone}
 */
export function score(input) {
  const target = TARGETS[input.oudlers];
  const made = input.points >= target;
  const sign = made ? 1 : -1;
  const diff = Math.floor((Math.abs(input.points - target) + 1) / 2); // half points round up
  const base = 25 + diff;
  const multiplier = MULTIPLIERS[input.bid];
  const petit = 10 * input.petit;
  const contract = (sign * base + petit) * multiplier;
  const poignees = Object.entries(POIGNEE_POINTS)
    .reduce((sum, [level, value]) => sum + value * (input.poignees?.[level] || 0), 0);
  const chelem = CHELEM_POINTS[input.chelem || 'none'];
  const perDefender = contract + sign * poignees + chelem;
  return {
    target, made, diff, base, multiplier, petit, contract, chelem, perDefender,
    poignees: poignees ? sign * poignees : 0,
  };
}

/** Who receives what, from the attack's side first: [{role, count, each}], sum always 0. */
export function shares(players, perDefender, alone) {
  const partner = players === 5 && !alone;
  const defenders = players - (partner ? 2 : 1);
  const taker = partner ? players - 3 : players - 1;
  const out = [{ role: 'taker', count: 1, each: taker * perDefender }];
  if (partner) out.push({ role: 'partner', count: 1, each: perDefender });
  out.push({ role: 'defender', count: defenders, each: perDefender ? -perDefender : 0 });
  return out;
}
