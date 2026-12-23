// German, the longest language, in the smallest window (900x600): no screen may overflow.
// The lessons are covered by lessons.mjs.
import { setSettings } from '../lib/env.mjs';
import { noOverflow, wide } from '../lib/checks.mjs';
import { findSeed } from '../lib/probe.mjs';
import { act, decision, leaveResult, newGame } from '../lib/table.mjs';

const SMALL = { width: 900, height: 600 };
const closeDialog = async (page) => {
  await page.keyboard.press('Escape');
  await page.waitForSelector('.dialog', { state: 'detached' });
};

/** Scores, last trick, pause and rules, opened over the table. */
async function panels(page, problems) {
  await page.locator('.tb-tool.is-scores').click();
  await wide(page, 'scores', problems);
  await closeDialog(page);
  await page.locator('.tb-tool.is-last').click();
  await wide(page, 'last trick', problems);
  await closeDialog(page);
  await page.keyboard.press('Escape');
  await wide(page, 'pause', problems);
  await page.locator('.tb-pause-main .btn').nth(2).click();
  await page.waitForSelector('.tb-rules .ref-chapter');
  await wide(page, 'rules during a game', problems);
  await page.keyboard.press('Escape');
  await page.waitForSelector('.tb-rules', { state: 'detached' });
  await closeDialog(page);
}

async function table(env) {
  await setSettings(env.server.base, { language: 'de', playerName: 'Maximiliane-Friederike' });
  const want = (g) => g.called && g.discarded && g.view.poignees.length > 0;
  const seed = await findSeed(env.server.base, { players: 5, level: 1, deals: 1, coach: true }, want);
  const page = await env.open({ ...SMALL, reducedMotion: 'reduce' });
  await newGame(page, { players: 5, coach: true, extra: { seed, deals: 1 } });
  const problems = [];
  const seen = new Set();
  const shot = new Set();
  const once = async (name) => { if (!shot.has(name)) { shot.add(name); await wide(page, name, problems); } };
  for (let i = 0; i < 40; i += 1) {
    const v = await decision(page);
    if (v.awaiting === 'gameOver') break;
    await once(v.awaiting === 'play' && v.poignees.length ? 'handful' : v.awaiting);
    if (v.awaiting !== 'play') await act(page, v, seen);
    else {
      if (!shot.has('hint')) {
        await page.keyboard.press('h');
        await page.waitForSelector('.tb-coach-speech.is-hint');
        await once('hint');
      }
      if (v.trick.number === 2) { await once('play with a last trick'); await panels(page, problems); }
      await act(page, v, seen);
    }
  }
  await page.waitForSelector('.tb-result');
  await page.waitForTimeout(600);
  await wide(page, 'result', problems);
  await page.locator('.tb-result-foot .btn').first().click();
  await wide(page, 'all hands', problems);
  await leaveResult(page, await decision(page));
  await page.waitForTimeout(400);
  await wide(page, 'podium', problems);
  await page.locator('.tb-podium .btn').first().click();
  await page.locator('.mn-sign-stats').click();
  await page.waitForSelector('.stats-grid, .stats-empty');
  await wide(page, 'statistics after a game', problems);
  env.note = `seed ${seed}`;
  noOverflow(problems);
}

async function screens(env) {
  await setSettings(env.server.base, { language: 'de' });
  const page = await env.open(SMALL);
  const problems = [];
  await wide(page, 'menu', problems);
  for (const name of ['play', 'learn', 'rules', 'stats', 'settings']) {
    await page.locator(`.mn-sign-${name}`).click();
    await page.waitForSelector('main:not(.screen-menu) > *');
    await wide(page, name, problems);
    await page.keyboard.press('Escape');
    await page.waitForSelector('.mn-nav');
  }
  // With a saved game: the menu has one more plaque and the setup asks what to do with it.
  await newGame(page, { extra: { seed: 4 } });
  await decision(page);
  await page.keyboard.press('Escape');
  await page.locator('.tb-pause-main button').last().click();
  await page.waitForSelector('.mn-sign-resume');
  await wide(page, 'menu with a saved game', problems);
  await page.locator('.mn-sign-play').click();
  await page.locator('.su-start').click();
  await page.waitForSelector('.su-replace');
  await wide(page, 'replace the saved game', problems);
  noOverflow(problems);
}

export default [
  { name: 'no overflow: table and panels (de, 900x600)', run: table },
  { name: 'no overflow: menu and screens (de, 900x600)', run: screens },
];
