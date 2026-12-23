// Motion helpers on the Web Animations API. All of them respect the speed setting and
// prefers-reduced-motion, and every returned promise resolves: an animation never blocks the game.

const FACTORS = { slow: 1.6, normal: 1, fast: 0.45 };
const CONFETTI = ['#17408B', '#D93A2B', '#FFC53D', '#1F6B4A', '#F4F8FA'];
let speed = 'normal';

export function setSpeed(name) { speed = FACTORS[name] ? name : 'normal'; }
export const getSpeed = () => speed;
export const speedFactor = () => FACTORS[speed];
export const reducedMotion = () =>
  Boolean(globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
/** Scales a "normal speed" duration in ms for the current settings. */
export const duration = (ms) => (reducedMotion() ? Math.min(ms, 1) : Math.round(ms * speedFactor()));

/** A cancellation scope: scope.cancel() releases every wait() and animation tied to it. */
export function createScope() {
  const hooks = new Set();
  const scope = {
    cancelled: false,
    onCancel(fn) {
      if (scope.cancelled) { fn(); return () => {}; }
      hooks.add(fn);
      return () => hooks.delete(fn);
    },
    cancel() {
      scope.cancelled = true;
      for (const fn of [...hooks]) fn();
      hooks.clear();
    },
  };
  return scope;
}

/** Pause for the game's pace (speed-aware). Resolves true, or false if the scope was cancelled. */
export function wait(ms, scope) {
  return new Promise((resolve) => {
    if (scope?.cancelled) { resolve(false); return; }
    let off = () => {};
    const timer = setTimeout(() => { off(); resolve(true); }, Math.round(ms * speedFactor()));
    if (scope) off = scope.onCancel(() => { clearTimeout(timer); resolve(false); });
  });
}

/**
 * el.animate() with scaled timing and a timeout guard. opts: ms, or
 * {duration, delay, easing, fill, iterations, composite, scope}. Resolves when done or cancelled.
 */
export function animate(el, keyframes, opts = {}) {
  const { scope, ...o } = typeof opts === 'number' ? { duration: opts } : opts;
  if (!el?.animate || scope?.cancelled) return Promise.resolve();
  const timing = { easing: 'cubic-bezier(.2,.7,.2,1)', ...o };
  timing.duration = duration(o.duration ?? 300);
  timing.delay = duration(o.delay ?? 0);
  return new Promise((resolve) => {
    let anim;
    let timer;
    let off = () => {};
    const done = () => { clearTimeout(timer); off(); resolve(); };
    try {
      anim = el.animate(keyframes, timing);
    } catch (err) {
      console.warn('animate', err);
      resolve();
      return;
    }
    // Removed elements may never fire onfinish: the timer is the safety net.
    const loops = Number.isFinite(timing.iterations) ? timing.iterations : 1;
    timer = setTimeout(done, timing.duration * loops + timing.delay + 400);
    anim.onfinish = done;
    anim.oncancel = done;
    if (scope) off = scope.onCancel(() => { anim.cancel(); done(); });
  });
}

const rectOf = (target) => (target?.getBoundingClientRect ? target.getBoundingClientRect() : target);

function offset(from, to) {
  const dx = from.left + from.width / 2 - (to.left + to.width / 2);
  const dy = from.top + from.height / 2 - (to.top + to.height / 2);
  return `translate(${dx}px, ${dy}px) scale(${to.width ? from.width / to.width : 1})`;
}

/** el is already at its final place; it flies in from fromRect (a DOMRect or an element). */
export function flyFrom(el, fromRect, opts = {}) {
  const from = rectOf(fromRect);
  if (!from || !el?.getBoundingClientRect) return Promise.resolve();
  const base = getComputedStyle(el).transform;
  const rest = base === 'none' ? '' : base;
  const start = `${offset(from, el.getBoundingClientRect())} ${rest}`;
  return animate(el, [{ transform: start }, { transform: rest || 'none' }],
    { duration: 380, fill: 'backwards', ...opts });
}

/** el leaves its place for target; it stays there until the caller removes or moves it. */
export function flyTo(el, target, opts = {}) {
  const to = rectOf(target);
  if (!to || !el?.getBoundingClientRect) return Promise.resolve();
  const transform = offset(to, el.getBoundingClientRect());
  return animate(el, [{ transform }], { duration: 380, fill: 'forwards', ...opts });
}

/** Turns el over; swap() is called edge-on to replace its face. */
export async function flipCard(el, swap, opts = {}) {
  const half = (opts.duration ?? 360) / 2;
  const edge = 'perspective(800px) rotateY(90deg)';
  const flat = 'perspective(800px) rotateY(0deg)';
  await animate(el, [{ transform: flat }, { transform: edge }],
    { ...opts, duration: half, easing: 'ease-in' });
  try { swap?.(el); } catch (err) { console.error('flipCard swap', err); }
  await animate(el, [{ transform: edge.replace('90', '-90') }, { transform: flat }],
    { ...opts, duration: half, easing: 'ease-out' });
}

/** Same animation on each element, `step` ms apart. keyframes may be a function (el, i). */
export function stagger(elements, keyframes, { step = 60, delay = 0, ...opts } = {}) {
  return Promise.all(Array.from(elements, (el, i) => animate(el,
    typeof keyframes === 'function' ? keyframes(el, i) : keyframes,
    { fill: 'backwards', ...opts, delay: delay + i * step })));
}

/** A big painted word ("Garde !", "Chelem !") over the screen, then gone. */
export async function burst(text, { tone = 'lamp', root = document.body, hold = 900, scope } = {}) {
  const el = document.createElement('div');
  el.className = `burst burst-${tone}`;
  el.setAttribute('role', 'status');
  el.textContent = text;
  root.append(el);
  await animate(el, [
    { opacity: 0, transform: 'scale(.4) rotate(-9deg)' },
    { opacity: 1, transform: 'scale(1.08) rotate(-2deg)', offset: 0.7 },
    { opacity: 1, transform: 'scale(1) rotate(-3deg)' },
  ], { duration: 420, scope });
  await wait(hold, scope);
  await animate(el, [{ opacity: 1 }, { opacity: 0, transform: 'translateY(-30px) rotate(-3deg)' }],
    { duration: 260, fill: 'forwards', scope });
  el.remove();
}

function makeFlakes(count, width) {
  return Array.from({ length: count }, (_, i) => ({
    x: Math.random() * width, y: -20 - Math.random() * 260, vx: (Math.random() - 0.5) * 90,
    vy: 90 + Math.random() * 170, spin: (Math.random() - 0.5) * 9, size: 7 + Math.random() * 8,
    color: CONFETTI[i % CONFETTI.length],
  }));
}

function drawFlake(ctx, f, t) {
  ctx.save();
  ctx.translate(f.x + f.vx * t + Math.sin(t * 3 + f.spin) * 12, f.y + f.vy * t + 40 * t * t);
  ctx.rotate(f.spin * t);
  ctx.scale(1, Math.abs(Math.cos(f.spin * t * 1.3)) + 0.1);
  ctx.fillStyle = f.color;
  ctx.fillRect(-f.size / 2, -f.size / 4, f.size, f.size / 2);
  ctx.restore();
}

/** Paper confetti on a temporary canvas overlay. Skipped under reduced motion. */
export function confetti({ count = 160, length = 3200, scope } = {}) {
  if (reducedMotion() || scope?.cancelled) return Promise.resolve();
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) return Promise.resolve();
  canvas.className = 'confetti';
  canvas.setAttribute('aria-hidden', 'true');
  canvas.width = innerWidth;
  canvas.height = innerHeight;
  document.body.append(canvas);
  const flakes = makeFlakes(count, canvas.width);
  const total = length * Math.max(speedFactor(), 0.7);
  return new Promise((resolve) => {
    const start = performance.now();
    let frame = 0;
    let timer = 0;
    let off = () => {};
    const done = () => {
      cancelAnimationFrame(frame);
      clearTimeout(timer);
      off();
      canvas.remove();
      resolve();
    };
    const draw = (now) => {
      const t = Math.max(0, now - start) / 1000;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      canvas.style.opacity = String(Math.max(0, Math.min(1, (total - (now - start)) / 600)));
      for (const f of flakes) drawFlake(ctx, f, t);
      if (now - start < total) frame = requestAnimationFrame(draw);
      else done();
    };
    frame = requestAnimationFrame(draw);
    timer = setTimeout(done, total + 500);
    if (scope) off = scope.onCancel(done);
  });
}
