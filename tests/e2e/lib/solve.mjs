// Solves a lesson by clicking, from its own data (static/js/screens/learn/lessons).
import { check } from './env.mjs';
import { wide } from './checks.mjs';

const SPOT = { position: { x: 8, y: 24 } }; // the visible strip of an overlapped card

/** The lessons as plain data, with the card expected from the player in each scripted trick. */
export const lessonList = (page) => page.evaluate(async () => {
  const { LESSONS } = await import('/js/screens/learn/lessons/index.js');
  const { expectedPlay } = await import('/js/screens/learn/judge.js');
  return LESSONS.map((lesson) => ({
    ...lesson,
    steps: lesson.steps.map((s) => (s.tricks ? { ...s, expected: s.tricks.map(expectedPlay) } : s)),
  }));
});

const action = (page, id) => page.locator(`.lteacher [data-action="${id}"]`);
const wrong = (page) => page.locator('.lbubble[data-tone="wrong"]');

/** One wrong answer first: it must be explained and leave the question open. */
async function mistake(page, step) {
  const option = step.options.find((o) => o !== step.answer);
  await page.locator(`.loption[data-option="${option}"]`).click();
  await wrong(page).waitFor();
  check((await page.locator('.lwords').textContent()).trim().length > 10, `${step.id}: no explanation`);
}

async function tricks(page, step, problems, where) {
  await action(page, 'go').click();
  for (const [i, card] of step.expected.entries()) {
    const own = page.locator(`.lmine button[data-card="${card}"]`);
    // The click is ignored until the opponents have played: try again until it is taken.
    for (let tries = 0; !(await action(page, 'go').count()); tries += 1) {
      check(tries < 60, `${step.id}: trick ${i + 1} never accepts ${card}`);
      if (await own.count()) await own.click(SPOT);
      await page.waitForTimeout(150);
    }
    if (i === 0) await wide(page, `${where} trick`, problems);
    await action(page, 'go').click();
  }
}

const SOLVERS = {
  show: async () => {},
  pick: (page, step) => page.locator(`.lstage button.card[data-card="${step.answer[0]}"]`).click(SPOT),
  async many(page, step) {
    for (const card of step.answer) await page.locator(`.lstage button.card[data-card="${card}"]`).click(SPOT);
  },
  async sort(page, step) {
    for (const card of step.answer) await page.locator(`.lheap button[data-card="${card}"]`).click(SPOT);
  },
  async choice(page, step) {
    await mistake(page, step);
    await page.locator(`.loption[data-option="${step.answer}"]`).click();
  },
  async count(page, step) {
    await page.locator('.lcount input').fill(String(step.total));
    await action(page, 'check').click();
  },
  async target(page, step) {
    for (let i = 0; i < step.goal; i += 1) await page.locator('.ltarget button.card').nth(i).click();
  },
  async discard(page, step) {
    for (const card of step.best) await page.locator(`.lmine button[data-card="${card}"]`).click(SPOT);
    await action(page, 'check').click();
  },
  hand: tricks,
};

/** Goes through every step of the lesson on screen; the last click leaves the lesson. */
export async function solve(page, lesson, problems) {
  for (const step of lesson.steps) {
    const where = `${lesson.id}/${step.id}`;
    await page.waitForSelector(`.lstage[data-step="${step.id}"]`);
    await wide(page, where, problems);
    if (step.kind === 'launch') {
      await action(page, 'launch').click();
      await page.waitForSelector('.tb-hand .card');
      await wide(page, `${where} table`, problems);
      return;
    }
    await SOLVERS[step.kind](page, step, problems, where);
    const next = action(page, 'next');
    await next.waitFor();
    await wide(page, `${where} answered`, problems);
    await next.click();
  }
}
