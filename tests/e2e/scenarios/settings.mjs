// Settings survive a restart of the program; the rules can be searched.
import { check, rpc, setSettings } from '../lib/env.mjs';
import { noRawText } from '../lib/checks.mjs';

const WANTED = { language: 'de', speed: 'slow', tableTheme: 'nuit', confirmPlay: true, fourColours: true, playerName: 'Zoé', sound: true };

async function choose(page) {
  await page.locator('.mn-sign-settings').click();
  await page.locator('[data-focus="lang-2"]').click(); // fr, en, de, es
  await page.locator('[data-focus="speed-0"]').click();
  await page.locator('[data-focus="theme-nuit"]').click();
  await page.locator('label:has([data-focus="confirm"])').click();
  await page.locator('label:has([data-focus="four"])').click();
  await page.locator('label:has([data-focus="sound"])').click();
  await page.locator('[data-focus="name"]').fill(WANTED.playerName);
  await page.locator('[data-focus="back"]').click();
  await page.waitForSelector('.mn-nav');
}

export default [
  {
    name: 'settings kept after a server restart',
    async run(env) {
      await setSettings(env.server.base, {});
      await choose(await env.open());
      await env.restart();
      const { settings } = await rpc(env.server.base, 'Bootstrap');
      for (const [key, value] of Object.entries(WANTED)) {
        check(settings[key] === value, `${key} is ${JSON.stringify(settings[key])} after the restart`);
      }
      const page = await env.open();
      const root = await page.evaluate(() => ({ lang: document.documentElement.lang, ...document.documentElement.dataset }));
      check(root.lang === 'de' && root.theme === 'nuit' && root.speed === 'slow' && root.fourColours === 'true',
        `not applied at launch: ${JSON.stringify(root)}`);
      await page.locator('.mn-sign-settings').click();
      check((await page.locator('[data-focus="name"]').inputValue()) === WANTED.playerName, 'name field empty');
      check(await page.locator('[data-focus="confirm"]').isChecked(), 'confirmation toggle off');
    },
  },
  {
    name: 'rules search in 4 languages',
    async run(env) {
      await setSettings(env.server.base, {});
      const page = await env.open();
      await page.locator('.mn-sign-rules').click();
      const box = page.locator('.ref-search');
      const sections = () => page.locator('.ref-section:visible').count();
      for (const [lang, word] of [['fr', 'ecart'], ['en', 'excuse'], ['de', 'stich'], ['es', 'triunfo']]) {
        await page.evaluate(async (l) => { await (await import('/js/state.js')).saveSettings({ language: l }); }, lang);
        await page.waitForFunction((l) => document.documentElement.lang === l, lang);
        await box.fill('');
        const all = await sections();
        await box.fill(word);
        const some = await sections();
        check(some > 0 && some < all, `${lang}: "${word}" shows ${some} of ${all} sections`);
        check((await page.locator('.ref-page mark').count()) > 0, `${lang}: "${word}" is not highlighted`);
        await box.fill('qzxqzx');
        check((await sections()) === 0, `${lang}: nonsense still shows sections`);
        check((await page.locator('.ref-status').textContent()).includes('qzxqzx'), `${lang}: no "nothing found" message`);
        await noRawText(page, `rules ${lang}`);
      }
      await box.press('Escape');
      check((await box.inputValue()) === '' && (await sections()) > 0, 'Escape does not empty the search');
      await box.press('Escape');
      await page.waitForSelector('.mn-nav');
    },
  },
];
