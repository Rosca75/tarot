// What a scenario receives: its server, its browser page(s) and a few helpers. Any console
// error or warning, page error or failed request makes the scenario fail.
import fs from 'node:fs';
import path from 'node:path';
import { startServer } from './server.mjs';

const TIMEOUT = 240000; // generous: a busy machine must not make the suite fail
const IGNORED = /AudioContext|willReadFrequently/;

export function check(condition, message) {
  if (!condition) throw new Error(message);
}

/** Calls one App method over HTTP, as static/js/api.js does under the devserver. */
export async function rpc(base, method, ...args) {
  const res = await fetch(`${base}/api/${method}`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(args),
  });
  if (!res.ok) throw new Error(`${method}: HTTP ${res.status}`);
  return res.json();
}

export async function setSettings(base, patch) {
  const { settings } = await rpc(base, 'Bootstrap');
  return rpc(base, 'SaveSettings', { ...settings, language: 'en', speed: 'fast', sound: false, ...patch });
}

function watch(page, errors) {
  page.on('console', (m) => {
    if (['error', 'warning'].includes(m.type()) && !IGNORED.test(m.text())) errors.push(`console ${m.type()}: ${m.text()}`);
  });
  page.on('pageerror', (e) => errors.push(`page error: ${e.message}`));
  page.on('response', (r) => { if (r.status() >= 400) errors.push(`HTTP ${r.status()} ${r.url()}`); });
}

function createEnv(browser, work, data) {
  const contexts = [];
  const errors = [];
  const env = {
    errors, server: null, note: '',
    async restart() {
      await env.server?.stop();
      env.server = await startServer(work, data);
    },
    /** A new context showing the menu. */
    async open({ width = 1200, height = 800, reducedMotion = 'no-preference' } = {}) {
      const context = await browser.newContext({ viewport: { width, height }, reducedMotion });
      contexts.push(context);
      const page = await context.newPage();
      page.setDefaultTimeout(15000);
      watch(page, errors);
      await page.goto(`${env.server.base}/`);
      await page.waitForSelector('.mn-nav');
      return page;
    },
    pages: () => contexts.flatMap((c) => c.pages()),
    async close() {
      await Promise.all(contexts.map((c) => c.close().catch(() => {})));
      await env.server?.stop();
    },
  };
  return env;
}

/** scenario: { name, run(env) }. Never throws. */
export async function runScenario(browser, work, scenario) {
  const started = Date.now();
  const slug = scenario.name.replace(/\W+/g, '-');
  const data = path.join(work.dir, `data-${slug}`);
  fs.mkdirSync(data, { recursive: true });
  const env = createEnv(browser, work, data);
  const failures = [];
  let timer;
  try {
    await env.restart();
    await Promise.race([
      scenario.run(env),
      new Promise((_, reject) => { timer = setTimeout(() => reject(new Error(`timed out after ${TIMEOUT / 1000}s`)), TIMEOUT); }),
    ]);
  } catch (err) {
    failures.push(err.message.split('\n').slice(0, 8).join('\n          '));
    for (const [i, page] of env.pages().entries()) {
      const file = path.join(work.dir, `fail-${slug}-${i}.png`);
      await page.screenshot({ path: file, timeout: 5000 }).then(() => failures.push(`screenshot: ${file}`)).catch(() => {});
    }
  } finally {
    clearTimeout(timer);
  }
  failures.push(...[...new Set(env.errors)].slice(0, 6));
  await env.close();
  return { name: scenario.name, ok: failures.length === 0, failures, note: env.note, ms: Date.now() - started };
}
