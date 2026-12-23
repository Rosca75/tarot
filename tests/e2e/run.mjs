// End-to-end suite: the real application in a headless browser.
//
//   node tests/e2e/run.mjs            every scenario
//   node tests/e2e/run.mjs lessons    only the scenarios whose name contains "lessons"
//
// Builds the devserver into a temporary directory, runs each scenario in its own browser context
// with its own server and data directory, prints a report and exits non-zero on failure.
// Needs Go and playwright (local or global) with Chromium. E2E_JOBS sets the parallelism,
// E2E_PORTS the port range ("8881-8899"), E2E_KEEP=1 keeps the temporary directory.
import fs from 'node:fs';
import { loadPlaywright } from './lib/playwright.mjs';
import { build, stopAll } from './lib/server.mjs';
import { runScenario } from './lib/env.mjs';
import menu from './scenarios/menu.mjs';
import matches from './scenarios/matches.mjs';
import coach from './scenarios/coach.mjs';
import resume from './scenarios/resume.mjs';
import table from './scenarios/table.mjs';
import lessons from './scenarios/lessons.mjs';
import settings from './scenarios/settings.mjs';
import overflow from './scenarios/overflow.mjs';

const WATCHDOG = 600000;
// Longest first, so that the pool ends early.
const ALL = [...lessons, ...matches, ...overflow, ...coach, ...table, ...resume, ...menu, ...settings];
const filter = process.argv[2] || '';
const list = ALL.filter((s) => s.name.includes(filter));
const jobs = Math.max(1, Number(process.env.E2E_JOBS) || 4);

async function pool(items, size, work) {
  const queue = [...items];
  await Promise.all(Array.from({ length: Math.min(size, queue.length) }, async () => {
    while (queue.length) await work(queue.shift());
  }));
}

function report(r) {
  const time = `${(r.ms / 1000).toFixed(1)}s`.padStart(6);
  console.log(`${r.ok ? '  ok  ' : '  FAIL'} ${time}  ${r.name}${r.note ? `  (${r.note})` : ''}`);
  for (const line of r.failures) console.log(`          ${line}`);
}

async function main() {
  if (!list.length) throw new Error(`no scenario matches "${filter}"`);
  const started = Date.now();
  const { chromium } = loadPlaywright();
  const work = build();
  console.log(`e2e: ${list.length} scenarios, ${jobs} at a time (devserver built in ${((Date.now() - started) / 1000).toFixed(1)}s)`);
  const browser = await chromium.launch();
  const results = [];
  try {
    await pool(list, jobs, async (scenario) => {
      const result = await runScenario(browser, work, scenario);
      results.push(result);
      report(result);
    });
  } finally {
    await browser.close().catch(() => {});
    stopAll();
  }
  const failed = results.filter((r) => !r.ok).length;
  console.log(`e2e: ${results.length - failed} passed, ${failed} failed in ${((Date.now() - started) / 1000).toFixed(1)}s`);
  if (failed || process.env.E2E_KEEP) console.log(`e2e: logs and screenshots kept in ${work.dir}`);
  else fs.rmSync(work.dir, { recursive: true, force: true });
  return failed ? 1 : 0;
}

for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(signal, () => { stopAll(); process.exit(130); });
process.on('exit', stopAll);
setTimeout(() => { console.error('e2e: global timeout'); stopAll(); process.exit(1); }, WATCHDOG).unref();

main().then((code) => process.exit(code), (err) => {
  console.error(`e2e: ${err.stack || err.message}`);
  stopAll();
  process.exit(1);
});
