// Complete matches by clicking, for 3, 4 and 5 players, from the setup form to the podium.
import { check, setSettings, rpc } from '../lib/env.mjs';
import { noRawText } from '../lib/checks.mjs';
import { findSeed } from '../lib/probe.mjs';
import { act, decision, handCard, leaveResult, newGame, SPOT, view } from '../lib/table.mjs';

/** A click on a card the rules forbid: nothing is played and the reason is written. */
async function refused(page, v) {
  const bad = v.hand.find((c) => !v.legalCards.includes(c));
  await handCard(page, bad).click({ ...SPOT, force: true }); // aria-disabled, but clickable
  const reason = page.locator('.tb-reason');
  await reason.waitFor();
  check((await reason.textContent()).trim().length > 8, 'the refusal gives no explanation');
  await noRawText(page, 'refused card');
  const after = await view(page);
  check(after.version === v.version && after.hand.length === v.hand.length, 'the illegal card was played');
}

/** Plays `deals` deals to the podium. Returns what the human had to do on the way. */
async function match(env, { players, deals, want, motion }) {
  await setSettings(env.server.base, { playerName: 'Testeur' });
  const seed = await findSeed(env.server.base, { players, level: 1, deals, coach: false }, want);
  const page = await env.open({ reducedMotion: motion ? 'no-preference' : 'reduce' });
  await newGame(page, { players, extra: { seed, deals } });
  const seen = new Set();
  let scored = 0;
  for (let i = 0; i < 90 * deals; i += 1) {
    const v = await decision(page);
    if (v.awaiting === 'nextDeal' || v.awaiting === 'gameOver') {
      scored += 1;
      const sum = v.result.scores.reduce((a, b) => a + b, 0);
      check(sum === 0, `the scores of the deal add up to ${sum}`);
      await noRawText(page, 'result');
      await leaveResult(page, v);
      if (v.awaiting === 'gameOver') break;
      continue;
    }
    if (v.awaiting === 'play' && !seen.has('refused') && v.legalCards.length < v.hand.length) {
      await refused(page, v);
      seen.add('refused');
    }
    // Not always the first legal card, so that different situations come up.
    await act(page, v, seen, (legal) => legal[i % legal.length]);
  }
  check(scored === deals, `${scored} deals scored, expected ${deals}`);
  await noRawText(page, 'podium');
  check((await page.locator('.tb-step').count()) === Math.min(players, 3), 'podium steps missing');
  env.note = `seed ${seed}: ${[...seen].join(' ')}`;
  return { page, seen };
}

const need = (seen, ...what) => {
  const missing = what.filter((w) => !seen.has(w));
  check(!missing.length, `never happened: ${missing.join(', ')}`);
};

export default [
  {
    name: 'match 5 players, 2 deals with call, to the podium',
    async run(env) {
      const { seen } = await match(env, { players: 5, deals: 2, want: (g) => g.called && g.discarded && g.view.poignees.length > 0 });
      need(seen, 'call', 'discard', 'handful', 'play', 'refused');
    },
  },
  {
    name: 'match 4 players with animations, then statistics',
    async run(env) {
      const { page, seen } = await match(env, { players: 4, deals: 1, motion: true, want: (g) => g.discarded });
      need(seen, 'discard', 'play', 'refused');
      await page.locator('.tb-podium .btn').first().click();
      await page.locator('.mn-sign-stats').click();
      await page.waitForSelector('.stats-grid');
      await noRawText(page, 'stats');
      const { stats } = await rpc(env.server.base, 'Bootstrap');
      check(stats.totals.deals === 1 && stats.totals.matches === 1, `stats count ${stats.totals.deals} deals, ${stats.totals.matches} matches`);
      check(stats.tables.length === 1 && stats.tables[0].players === 4, 'the table of the match is missing');
      const details = await page.locator('.stats-overview .stats-detail').allTextContents();
      check(/\b1\b/.test(details[0]) && /\b1\b/.test(details[1]), `headline figures: ${details.join(' / ')}`);
      check((await page.locator('.stats-tables tbody tr').count()) === 1, 'one line by table expected');
    },
  },
  {
    name: 'match 3 players to the podium',
    async run(env) {
      const { seen } = await match(env, { players: 3, deals: 1, want: (g) => g.discarded && g.view.poignees.length > 0 });
      need(seen, 'discard', 'handful', 'play', 'refused');
    },
  },
];
