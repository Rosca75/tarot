// Drives the game table with real clicks.
import { check } from './env.mjs';
import { bidOf, callOf, discardOf } from './policy.mjs';

export const SPOT = { position: { x: 14, y: 40 } }; // the visible strip of a fanned card
export const handCard = (page, id) => page.locator(`.tb-hand [data-card="${id}"]`);

export const view = (page) => page.evaluate(async () => {
  const { state } = await import('/js/state.js');
  return document.querySelector('.tb') ? state.view : null;
});

/** Waits for a view accepted by `want`. With skip, clicks the mat to cut the pauses short. */
export async function until(page, want, { skip = true, label = 'a view', ms = 20000 } = {}) {
  const end = Date.now() + ms;
  for (;;) {
    const v = await view(page);
    if (v && want(v)) return v;
    check(Date.now() < end, `table stuck waiting for ${label}: phase ${v?.phase}, awaiting ${v?.awaiting}, version ${v?.version}`);
    if (skip && v?.awaiting === 'none') await page.evaluate(() => document.querySelector('.tb-zone')?.click());
    await page.waitForTimeout(40);
  }
}

export const decision = (page, options) => until(page, (v) => v.awaiting !== 'none', { label: 'a decision', ...options });
// state.view keeps the old question until the answer has been animated: always wait for the
// new version after a click.
export const moved = (page, before) => until(page, (v) => v.version > before.version, { skip: false, label: `the answer to "${before.awaiting}"` });

/** Starts a match through the menu and the setup form, adding `extra` (seed, deals) to NewGame. */
export async function newGame(page, { players = 4, level = 1, coach = false, extra = {} } = {}) {
  await page.route('**/api/NewGame', (route) => {
    const [config] = route.request().postDataJSON();
    return route.continue({ postData: JSON.stringify([{ ...config, ...extra }]) });
  });
  await page.locator('.mn-sign-play').click();
  await page.locator(`label:has(input[name="setup-players"][value="${players}"])`).click();
  await page.locator(`label:has(input[name="setup-level"][value="${level}"])`).click();
  const toggle = page.locator('.su-coach input');
  if ((await toggle.isChecked()) !== coach) await page.locator('.su-coach label').click();
  await page.locator('.su-start').click();
  await page.waitForSelector('.tb');
}

/** Makes the human's current choice by clicking. `seen` collects what happened. */
export async function act(page, v, seen, pickCard = (legal) => legal[0]) {
  if (v.awaiting === 'bid') await page.locator(`.tb-bid[data-bid="${bidOf(v)}"]`).click();
  else if (v.awaiting === 'call') {
    await page.locator(`.tb-call-cards [data-card="${callOf(v)}"]`).click();
    seen.add('call');
  } else if (v.awaiting === 'discard') {
    for (const card of discardOf(v)) await handCard(page, card).click(SPOT);
    await page.locator('.tb-discard-go').click();
    seen.add('discard');
  } else if (v.awaiting === 'announce') await page.locator('.tb-ask-slam .btn').first().click();
  else {
    if (v.poignees.length) {
      await page.locator('.tb-ask-handful .segmented button').last().click();
      seen.add('handful');
    }
    await handCard(page, pickCard(v.legalCards)).click(SPOT);
    seen.add('play');
  }
  await moved(page, v);
}

/** Plays decisions until want(view) is true. */
export async function playUntil(page, want, seen = new Set(), options) {
  for (let i = 0; i < 80; i += 1) {
    const v = await decision(page, options);
    if (want(v)) return v;
    await act(page, v, seen);
  }
  throw new Error('the situation never came');
}

/** From the end of a deal: next deal, or the podium when the match is over. */
export async function leaveResult(page, v) {
  await page.waitForSelector('.tb-result');
  await page.locator('.tb-result-foot .plaque').click();
  if (v.awaiting === 'gameOver') await page.waitForSelector('.tb-podium');
  else await moved(page, v);
}
