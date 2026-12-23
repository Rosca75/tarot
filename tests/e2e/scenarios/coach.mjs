// Coach mode: a hint on request at each kind of decision, and a comment after a mistake.
import { check, setSettings } from '../lib/env.mjs';
import { noRawText } from '../lib/checks.mjs';
import { findMistakeSeed, findSeed } from '../lib/probe.mjs';
import { act, decision, moved, newGame, playUntil, view } from '../lib/table.mjs';

const speech = (page, tone) => page.locator(`.tb-coach-speech.is-${tone}`);

async function hint(page, where, click) {
  await click();
  const box = speech(page, 'hint');
  await box.waitFor();
  const lines = await box.locator('p').count();
  check(lines > 0 && (await box.textContent()).trim().length > 20, `${where}: the hint explains nothing`);
  await noRawText(page, where);
}

export default [
  {
    name: 'coach: hint and feedback on a bid',
    async run(env) {
      await setSettings(env.server.base, {});
      const seed = await findMistakeSeed(env.server.base, { players: 4, level: 1, deals: 5, coach: true });
      const page = await env.open();
      await newGame(page, { coach: true, extra: { seed } });
      await decision(page);
      await hint(page, 'bid', () => page.locator('.tb-coach-ask').click());
      check((await page.locator('.tb-bid.is-suggested').count()) === 1, 'no bid is pointed out');
      await page.locator('.tb-bid[data-bid="gardeContre"]').click();
      await speech(page, 'mistake').waitFor();
      check((await speech(page, 'mistake').locator('p').count()) > 0, 'the mistake is not explained');
      await noRawText(page, 'feedback');
      env.note = `seed ${seed}`;
    },
  },
  {
    name: 'coach: hints on discard and play',
    async run(env) {
      await setSettings(env.server.base, {});
      const seed = await findSeed(env.server.base, { players: 4, level: 1, deals: 5, coach: true }, (g) => g.discarded);
      const page = await env.open();
      await newGame(page, { coach: true, extra: { seed } });
      const v = await playUntil(page, (x) => x.awaiting === 'discard');
      await hint(page, 'discard', () => page.locator('.tb-coach-ask').click());
      await page.locator('.tb-coach-speech .btn-secondary').click();
      check((await page.locator('.tb-slot .card').count()) === v.discard.count, 'the advised discard was not placed');
      await page.locator('.tb-discard-go').click();
      await moved(page, v);
      const playing = await playUntil(page, (x) => x.awaiting === 'play');
      await hint(page, 'play', () => page.keyboard.press('h'));
      const advised = page.locator('.tb-hand .card.is-suggested');
      check((await advised.count()) === 1, 'no card is pointed out');
      check(playing.legalCards.includes(await advised.getAttribute('data-card')), 'the advised card is not legal');
      await act(page, await view(page), new Set());
      env.note = `seed ${seed}`;
    },
  },
];
