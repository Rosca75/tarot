// Launch, the menu and its screens in the four languages; a new game through the setup form.
import { check, setSettings } from '../lib/env.mjs';
import { noRawText, settle } from '../lib/checks.mjs';
import { newGame, view } from '../lib/table.mjs';

const WORDS = { fr: 'Jouer', en: 'Play', de: 'Spielen', es: 'Jugar' };
const SCREENS = ['setup', 'learn', 'rules', 'stats', 'settings'];

async function tour(page, lang) {
  await noRawText(page, `menu ${lang}`);
  for (const name of SCREENS) {
    await page.evaluate(async (n) => { await (await import('/js/app.js')).navigate(n); }, name);
    await page.waitForSelector(`body[data-screen="${name}"] main > *`);
    await settle(page);
    check(!(await page.locator('.app-error').count()), `${name} ${lang} failed to load`);
    await noRawText(page, `${name} ${lang}`);
    await page.keyboard.press('Escape');
    await page.waitForSelector('.mn-nav');
  }
}

export default [
  {
    name: 'menu and screens in 4 languages',
    async run(env) {
      await setSettings(env.server.base, { language: 'fr' });
      const page = await env.open();
      for (const lang of ['fr', 'de', 'es', 'en']) {
        await page.locator(`.mn-langs button[lang="${lang}"]`).click();
        await page.waitForFunction((l) => document.documentElement.lang === l, lang);
        const label = await page.locator('.mn-sign-play .plaque-label').textContent();
        check(label.includes(WORDS[lang]), `play plaque in ${lang} says "${label}"`);
        await tour(page, lang);
      }
      // The language chosen last is still there after a reload.
      await page.reload();
      await page.waitForSelector('.mn-nav');
      check((await page.getAttribute('html', 'lang')) === 'en', 'language lost on reload');
    },
  },
  {
    name: 'new game through the setup form',
    async run(env) {
      await setSettings(env.server.base, {});
      const page = await env.open();
      await newGame(page, { players: 3, level: 2, coach: true });
      const v = await view(page);
      check(v.config.players === 3 && v.config.level === 2 && v.config.coach === true && v.config.deals === 5,
        `wrong config ${JSON.stringify(v.config)}`);
      check(v.seats.length === 3, 'three seats expected');
      await page.waitForSelector('.tb-hand .card');
      await noRawText(page, 'table');
    },
  },
];
