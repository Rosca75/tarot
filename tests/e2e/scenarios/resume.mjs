// Leaving, resuming and reloading in the middle of a trick; changing language during a game.
import { check, setSettings } from '../lib/env.mjs';
import { noRawText, settle } from '../lib/checks.mjs';
import { act, decision, newGame, playUntil, view } from '../lib/table.mjs';

const midTrick = (v) => v.awaiting === 'play' && v.trick.plays.length > 0;
const snapshot = (v) => JSON.stringify([v.hand, v.trick.plays, v.trick.number, v.contract, v.seats.map((s) => s.score)]);

/** The table shows exactly what was left: the hand, the cards of the trick, the turn. */
async function same(page, wanted, after) {
  // Lit cards first: until the table is drawn again, state.view still holds the old view.
  await page.waitForSelector('.tb-hand .is-legal');
  const v = await decision(page);
  check(snapshot(v) === wanted, `the game changed after ${after}`);
  await settle(page);
  check((await page.locator('.tb-hand .card').count()) === v.hand.length, `hand not drawn after ${after}`);
  const shown = await page.locator('.tb-zone .card[data-card]').evaluateAll((els) => els.map((e) => e.dataset.card));
  const lost = v.trick.plays.filter((p) => !shown.includes(p.card));
  check(!lost.length, `cards of the trick not on the table after ${after}: ${lost.map((p) => p.card)}`);
}

export default [
  {
    name: 'leave, resume and reload in mid-trick',
    async run(env) {
      await setSettings(env.server.base, {});
      const page = await env.open();
      await newGame(page, { extra: { seed: 4 } });
      const left = await playUntil(page, midTrick);
      await page.keyboard.press('Escape');
      await page.locator('.tb-pause-main button').last().click(); // leave: the game is saved
      await page.locator('.mn-sign-resume').click();
      await page.waitForSelector('.tb');
      await same(page, snapshot(left), 'leaving and resuming');
      await page.reload();
      await page.locator('.mn-sign-resume').click();
      await page.waitForSelector('.tb');
      await same(page, snapshot(left), 'a reload');
      await act(page, await view(page), new Set());
      await playUntil(page, (v) => v.awaiting === 'play' && v.trick.number > left.trick.number);
    },
  },
  {
    name: 'change language during a game',
    async run(env) {
      await setSettings(env.server.base, {});
      const page = await env.open();
      await newGame(page, { coach: true, extra: { seed: 4 } });
      const before = await playUntil(page, midTrick);
      const status = new Set();
      for (const lang of ['de', 'es', 'fr', 'en']) {
        await page.keyboard.press('Escape');
        await page.locator('.tb-pause-dialog .segmented button', { hasText: new RegExp(`^${lang.toUpperCase()}$`) }).click();
        await page.waitForFunction((l) => document.documentElement.lang === l, lang);
        await page.waitForSelector('.tb-pause-dialog');
        await noRawText(page, `pause ${lang}`);
        await page.keyboard.press('Escape');
        await page.waitForSelector('.tb-pause-dialog', { state: 'detached' });
        await page.waitForSelector('.tb-status:visible');
        status.add(await page.locator('.tb-status').textContent());
        await noRawText(page, `table ${lang}`);
      }
      check(status.size === 4, `the status line did not follow the language: ${[...status].join(' | ')}`);
      const v = await decision(page);
      check(snapshot(v) === snapshot(before), 'changing language changed the game');
      await act(page, v, new Set());
    },
  },
];
