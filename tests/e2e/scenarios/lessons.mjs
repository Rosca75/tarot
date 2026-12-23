// The twelve lessons from the map to the last one, solved by clicking, in German in a 900x600
// window: every step must work, fit the window and be translated.
import { check, rpc, setSettings } from '../lib/env.mjs';
import { noOverflow, wide } from '../lib/checks.mjs';
import { solve, lessonList } from '../lib/solve.mjs';

/** Walks the lessons from..to (indexes), starting on the map and following "next lesson". */
async function walk(env, from, to, reducedMotion) {
  const before = (await lessonListFrom(env)).slice(0, from).map((l) => l.id);
  await setSettings(env.server.base, { language: 'de', lessonsDone: before });
  const page = await env.open({ width: 900, height: 600, reducedMotion });
  const lessons = await lessonList(page);
  const problems = [];
  await page.locator('.mn-sign-learn').click();
  await wide(page, 'map', problems);
  await page.locator(`.lstop[data-lesson="${lessons[from].id}"]`).click();
  for (let i = from; i < to; i += 1) {
    await solve(page, lessons[i], problems);
    if (i === lessons.length - 1) break;
    await page.waitForSelector('.lfinish');
    await wide(page, `${lessons[i].id} finished`, problems);
    if (i + 1 < to) await page.locator('[data-action="next-lesson"]').click();
  }
  return { page, lessons, problems };
}

/** The lesson ids are data of the frontend: read them in a page of their own. */
async function lessonListFrom(env) {
  const page = await env.open();
  const lessons = await lessonList(page);
  await page.close();
  return lessons;
}

const done = async (env) => (await rpc(env.server.base, 'Bootstrap')).settings.lessonsDone;

async function part(env, from, to, motion = 'reduce') {
  const { lessons, problems } = await walk(env, from, to, motion);
  const kept = await done(env);
  const missing = lessons.slice(from, to).filter((l) => !kept.includes(l.id));
  check(!missing.length, `not recorded as done: ${missing.map((l) => l.id)}`);
  noOverflow(problems);
}

export default [
  { name: 'lessons 1-4 (de, 900x600)', run: (env) => part(env, 0, 4) },
  { name: 'lessons 5-8 (de, 900x600)', run: (env) => part(env, 4, 8) },
  { name: 'lessons 9-12 and first game (de, 900x600)', run: (env) => part(env, 8, 12, 'no-preference') },
];
