// Turns a DealResult into the lines of the bill. The amounts all come from Go; this only
// names the steps of S = (±(25 + diff) + petit) × multiplier ± handfuls + slam.
import { t, tn, formatHalf, formatScore } from '../../i18n/index.js';

export function billLines(r) {
  const sign = r.made ? 1 : -1;
  const petit = 10 * r.petitAuBout;
  const contract = (sign * r.base + petit) * r.multiplier;
  const lines = [
    { label: t('table.bill.base'), value: formatScore(sign * 25) },
    {
      label: t(r.made ? 'table.bill.over' : 'table.bill.under'), value: formatScore(sign * r.diff),
      note: t((r.points - r.target) % 2 ? 'table.bill.gap' : 'table.bill.gap.exact', { points: formatHalf(r.points), target: formatHalf(r.target) }),
    },
  ];
  if (petit) lines.push({ label: t('term.petitAuBout'), note: t(petit > 0 ? 'table.bill.petit.attack' : 'table.bill.petit.defence'), value: formatScore(petit) });
  lines.push({ kind: 'sum', label: `${t(`bid.${r.bid}`)} ×${r.multiplier}`, note: `${formatScore(sign * r.base + petit)} × ${r.multiplier}`, value: formatScore(contract) });
  for (const p of r.poignees) {
    lines.push({ label: t('table.bill.handful', { name: t(`rules.handful.${p.level}`) }), value: formatScore(sign * p.points) });
  }
  if (r.chelem.points || r.chelem.announced) lines.push({ label: slamLabel(r.chelem), value: formatScore(r.chelem.points) });
  const each = r.perDefender;
  lines.push({ kind: 'total', label: t(each >= 0 ? 'table.bill.pays' : 'table.bill.gets'), value: String(Math.abs(each)) });
  return lines;
}

function slamLabel(c) {
  if (c.made) return c.announced ? t('table.bill.slam.announced') : t('table.bill.slam.made');
  return c.defence ? t('table.bill.slam.defence') : t('table.bill.slam.failed');
}

/** Each seat with its role and how many shares it wins or loses. */
export function shares(r) {
  const alone = r.partner < 0 || r.partner === r.taker;
  const defenders = r.scores.length - (alone ? 1 : 2);
  return r.scores.map((_, seat) => {
    if (seat === r.taker) return { seat, role: 'taker', times: alone ? defenders : 2 };
    if (seat === r.partner) return { seat, role: 'partner', times: 1 };
    return { seat, role: 'defender', times: 1 };
  });
}
