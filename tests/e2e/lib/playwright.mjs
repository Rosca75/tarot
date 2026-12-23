// Finds playwright without a package.json: in the project, through NODE_PATH, or globally.
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import path from 'node:path';

const require = createRequire(import.meta.url);

function globalRoot() {
  try {
    return execFileSync('npm', ['root', '-g'], { encoding: 'utf8', shell: process.platform === 'win32' }).trim();
  } catch {
    return '';
  }
}

export function loadPlaywright() {
  try {
    return require('playwright');
  } catch {
    const root = globalRoot();
    if (root) {
      try {
        return require(path.join(root, 'playwright'));
      } catch { /* reported below */ }
    }
    throw new Error('playwright not found: npm install -g playwright && npx playwright install chromium');
  }
}
