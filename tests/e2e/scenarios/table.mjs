// The table under stress: dialogs opened in the middle of an animation, language changed while
// something is on screen, cards flying where they should.
import { check, setSettings } from '../lib/env.mjs';
import { discardOf } from '../lib/policy.mjs';
import { decision, handCard, newGame, playUntil, SPOT, until, view } from '../lib/table.mjs';

const inDialog = (page) => page.evaluate(() => Boolean(document.activeElement?.closest('.dialog')));

async function speak(page, lang) {
  await page.keyboard.press('Escape');
  await page.locator('.tb-pause-dialog .segmented button', { hasText: new RegExp(`^${lang.toUpperCase()}$`) }).click();
  await page.waitForFunction((l) => document.documentElement.lang === l, lang);
  await page.keyboard.press('Escape');
  await page.waitForSelector('.tb-pause-dialog', { state: 'detached' });
}

/** Watches the hand at every frame until `stop` matches; returns how many cards left the window. */
const strays = (page, stop) => page.evaluate((selector) => new Promise((resolve) => {
  let out = 0;
  const look = () => {
    for (const c of document.querySelectorAll('.tb-hand .card')) {
      const r = c.getBoundingClientRect();
      if (r.right > innerWidth + 12 || r.left < -12) out++;
    }
    if (document.querySelector(selector)) resolve(out); else requestAnimationFrame(look);
  };
  look();
}), stop);

export default [
  {
    name: 'table: a pause keeps the keyboard and stops the game',
    async run(env) {
      await setSettings(env.server.base, { speed: 'normal' });
      const page = await env.open();
      await newGame(page, { extra: { seed: 1 } });
      await page.waitForSelector('.tb-bubble:not([hidden])'); // an opponent is bidding
      await page.keyboard.press('Escape');
      await page.waitForSelector('.tb-pause-dialog');
      const before = await view(page);
      await page.waitForTimeout(2500);
      check(await inDialog(page), 'the table took the focus behind the pause');
      check((await view(page)).version === before.version, 'the game went on behind the pause');
      await page.keyboard.press('Enter'); // "back to the game"
      await page.waitForSelector('.tb-pause-dialog', { state: 'detached' });
      check((await decision(page, { skip: false })).awaiting === 'bid', 'Enter in the pause answered the auction');
    },
  },
  {
    name: 'table: taking the dog, choices survive a change of language',
    async run(env) {
      await setSettings(env.server.base, { speed: 'normal' });
      const page = await env.open();
      await newGame(page, { extra: { seed: 7 } });
      const v = await decision(page);
      check(v.awaiting === 'bid', `seed 7 starts with ${v.awaiting}`);
      await page.locator('.tb-bid[data-bid="garde"]').click();
      const out = await strays(page, '.tb-discard-go');
      check(!out, `cards of the hand out of the window while taking the dog (${out} times)`);
      const now = await until(page, (w) => w.awaiting === 'discard');
      const cards = discardOf(now);
      for (const id of cards.slice(0, 4)) await handCard(page, id).click(SPOT);
      await speak(page, 'es');
      check((await page.locator('.tb-slot .card').count()) === 4, 'the discard was emptied by the change of language');
      for (const id of cards.slice(4)) await handCard(page, id).click(SPOT);
      await page.locator('.tb-discard-go').click();
      await page.waitForSelector('.tb-discard-go', { state: 'detached', timeout: 1500 }).catch(() => check(false, 'the discard panel stays after the answer'));
    },
  },
  {
    name: 'table: the podium survives a change of language',
    async run(env) {
      await setSettings(env.server.base, {});
      const page = await env.open();
      await newGame(page, { extra: { seed: 8, deals: 0 } });
      await playUntil(page, (v) => v.awaiting === 'nextDeal'); // an endless match can end after a deal
      await page.waitForSelector('.tb-result');
      await page.keyboard.press('Escape');
      await page.locator('.tb-pause-main .btn').nth(3).click(); // end the match
      await page.locator('.dialog').last().locator('.btn').last().click();
      await page.waitForSelector('.tb-podium');
      await speak(page, 'de');
      check(await page.locator('.tb-podium').isVisible(), 'the podium is gone');
      await page.keyboard.press('Escape');
      check((await page.locator('.tb-pause-main .btn').count()) === 4, 'the pause still offers to end a match that is over');
    },
  },
];
