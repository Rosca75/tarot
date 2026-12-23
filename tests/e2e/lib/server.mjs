// Builds the devserver once and runs one instance per scenario (a server holds a single game).
import { execFileSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = fileURLToPath(new URL('../../../', import.meta.url));
const [FIRST, LAST] = (process.env.E2E_PORTS || '8881-8899').split('-').map(Number);
const running = new Set();
const taken = new Set();

/** { dir, bin }: a fresh temporary directory holding the devserver binary. */
export function build() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tarot-e2e-'));
  const bin = path.join(dir, process.platform === 'win32' ? 'dev.exe' : 'dev');
  execFileSync('go', ['build', '-tags', 'devserver', '-o', bin, '.'], { cwd: ROOT, stdio: 'inherit' });
  return { dir, bin };
}

const isFree = (port) => new Promise((resolve) => {
  const probe = net.createServer();
  probe.once('error', () => resolve(false));
  probe.listen(port, '127.0.0.1', () => probe.close(() => resolve(true)));
});

async function freePort() {
  for (let port = FIRST; port <= LAST; port += 1) {
    if (taken.has(port)) continue;
    taken.add(port);
    if (await isFree(port)) return port;
    taken.delete(port);
  }
  throw new Error(`no free port in ${FIRST}-${LAST}`);
}

const sleep = (ms) => new Promise((r) => { setTimeout(r, ms); });

async function answers(base, child) {
  for (let i = 0; i < 200; i += 1) {
    if (child.exitCode !== null) return false;
    try {
      const res = await fetch(`${base}/index.html`);
      if (res.ok) return child.exitCode === null;
    } catch { /* not listening yet */ }
    await sleep(50);
  }
  return false;
}

/** Starts a server on a free port: { base, stop() }. The same dataDir gives back the same data. */
export async function startServer({ bin, dir }, dataDir) {
  const port = await freePort();
  const log = fs.openSync(path.join(dir, `server-${port}.log`), 'a');
  const child = spawn(bin, ['-addr', `127.0.0.1:${port}`, '-data', dataDir], { cwd: ROOT, stdio: ['ignore', log, log] });
  fs.closeSync(log);
  running.add(child);
  const stop = async () => {
    if (child.exitCode === null && child.signalCode === null) {
      const gone = new Promise((r) => { child.once('exit', r); });
      child.kill();
      await gone;
    }
    running.delete(child);
    taken.delete(port);
  };
  const base = `http://127.0.0.1:${port}`;
  if (!(await answers(base, child))) {
    await stop();
    throw new Error(`devserver did not start on port ${port}`);
  }
  return { base, stop };
}

export function stopAll() {
  for (const child of running) child.kill('SIGKILL');
  running.clear();
}
