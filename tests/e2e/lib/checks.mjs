// Checks that apply to any screen: no untranslated text, nothing wider than the window.
import { check } from './env.mjs';

/** Lets the finite animations and transitions finish (at most 3 s). */
export async function settle(page) {
  await page.evaluate(async () => {
    const finite = document.getAnimations().filter((a) => a.effect?.getComputedTiming().endTime !== Infinity);
    await Promise.race([
      Promise.all(finite.map((a) => a.finished.catch(() => {}))),
      new Promise((r) => { setTimeout(r, 3000); }),
    ]);
  });
}

/** No translation key, unfilled {parameter}, "undefined" or "NaN" in what the player reads. */
export async function noRawText(page, where) {
  const bad = await page.evaluate(async () => {
    const en = await Promise.all(['common', 'menu', 'table', 'coach', 'lessons', 'rules']
      .map((domain) => import(`/js/i18n/en/${domain}.js`)));
    const roots = [...new Set(en.flatMap((m) => Object.keys(m.default).map((k) => k.split('.')[0])))];
    const key = new RegExp(`(?<![\\w./])(${roots.join('|')})\\.[a-zA-Z][\\w]*(\\.\\w+)*`);
    const texts = [document.title, document.body.innerText];
    for (const el of document.querySelectorAll('[aria-label], [title], [placeholder]')) {
      texts.push(el.getAttribute('aria-label'), el.getAttribute('title'), el.getAttribute('placeholder'));
    }
    const rules = [key, /\{\w+\}/, /\bundefined\b/, /\bNaN\b/, /\[object /];
    return texts.filter(Boolean).flatMap((text) => rules.map((r) => r.exec(text)?.[0]).filter(Boolean));
  });
  check(bad.length === 0, `${where}: raw text on screen: ${[...new Set(bad)].slice(0, 5).join(', ')}`);
}

/** Runs in the page: everything that makes the current screen too wide. */
function overflows() {
  const vw = document.documentElement.clientWidth;
  const found = [];
  const name = (el) => `${el.tagName.toLowerCase()}.${[...el.classList].join('.')} "${(el.textContent || '').trim().slice(0, 30)}"`;
  const shown = (el) => el.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true });
  if (document.documentElement.scrollWidth > vw + 1) found.push(`page is ${document.documentElement.scrollWidth}px wide`);
  for (const el of document.querySelectorAll('body *')) {
    if (el.scrollWidth > el.clientWidth + 1 && /auto|scroll/.test(getComputedStyle(el).overflowX) && shown(el)) {
      found.push(`horizontal scrollbar: ${name(el)} ${el.scrollWidth}>${el.clientWidth}`);
    }
  }
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const el = node.parentElement;
    // Card faces and drawings are pictures; visually hidden labels are for screen readers.
    if (!node.data.trim() || el.closest('svg, .sr-only') || !shown(el)) continue;
    const range = document.createRange();
    range.selectNodeContents(node);
    const box = range.getBoundingClientRect();
    if (box.width < 2) continue;
    if (box.right > vw + 1 || box.left < -1) found.push(`text outside the window: ${name(el)}`);
    const frame = el.closest('button, .plaque, .dialog, th, td, label, .panel');
    const edge = frame?.getBoundingClientRect();
    if (edge && (box.right > edge.right + 2 || box.left < edge.left - 2)) {
      found.push(`text sticks out of ${name(frame)} by ${Math.round(Math.max(box.right - edge.right, edge.left - box.left))}px`);
    }
  }
  for (const el of document.querySelectorAll('button, input, select, [role="dialog"]')) {
    const box = el.getBoundingClientRect();
    if (shown(el) && box.width > 1 && (box.right > vw + 1 || box.left < -1)) found.push(`control outside the window: ${name(el)}`);
  }
  return found;
}

/** Records the problems of the screen in `problems`; reported all together at the end. */
export async function wide(page, where, problems) {
  await settle(page);
  for (const what of await page.evaluate(overflows)) problems.push(`${where}: ${what}`);
  await noRawText(page, where);
}

export function noOverflow(problems) {
  const list = [...new Set(problems)];
  check(list.length === 0, `${list.length} layout problem(s):\n${list.slice(0, 7).join('\n')}`);
}
