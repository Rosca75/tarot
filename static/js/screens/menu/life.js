// What keeps the corner alive: blinks, tails, steam, a flock, a shooting star, and the
// answers of the regulars when they are clicked. Events are short and spaced out, so most
// of the time nothing moves and the page costs nothing.
import { h, on, clear } from '../../ui/dom.js';
import { t, onLanguageChange } from '../../i18n/index.js';
import { state } from '../../state.js';
import { play } from '../../fx/sound.js';
import { animate, stagger, wait, createScope, reducedMotion } from '../../fx/anim.js';
import { mouseFull } from '../../characters/index.js';
import { coletteSvg } from './scene/locals.js';
import { fanCards, nextHand } from './scene/index.js';
import { flyAway, stroll, peck } from './gaston.js';

const pick = (list) => list[Math.floor(Math.random() * list.length)];

// What Pixel answers, in turn: a pose and a line (menu.pixel.1, 2, 3...).
const PIXEL = ['oops', 'think', 'cheer', 'teach', 'oops', 'cheer'];
const COLETTE = ['happy', 'thinking', 'sad'];

/** A speech bubble next to one of the regulars. */
function createBubble(scene, scope) {
  const el = h('div', { class: 'mn-bubble', role: 'status', hidden: true });
  scene.el.querySelector('.mn-stage').append(el);
  let turn = 0;
  let line = null;
  scope.onCancel(onLanguageChange(() => { if (line) el.textContent = line(); }));
  return async (who, text, time = 3600) => {
    turn += 1;
    const mine = turn;
    line = text;
    el.textContent = text();
    el.dataset.who = who;
    el.hidden = false;
    animate(el, [{ opacity: 0, transform: 'scale(.7)' }, { opacity: 1, transform: 'none' }], { duration: 190, scope });
    await new Promise((done) => { const timer = setTimeout(done, time); scope.onCancel(() => { clearTimeout(timer); done(); }); });
    if (mine === turn) { el.hidden = true; line = null; }
  };
}

function greeting(phase) {
  const name = (state.settings.playerName || '').trim();
  // i18n: menu.hello.*
  if (state.hasSave) return () => t('menu.hello.save');
  return () => (name ? t(`menu.hello.${phase}.name`, { name }) : t(`menu.hello.${phase}`));
}

const hop = (el, scope) => animate(el, [
  { transform: 'none' }, { transform: 'translateY(-9%) scale(.97, 1.05)', offset: 0.4 },
  { transform: 'translateY(0) scale(1.05, .94)', offset: 0.78 }, { transform: 'none' },
], { duration: 420, scope });

function clickable(scene, say, scope) {
  const { pixel, colette, gaston, fan } = scene.parts;
  let pixelTurn = 0;
  let coletteTurn = 0;
  let flying = false;
  const answer = async (el, draw, rest, who, line) => {
    el.innerHTML = draw;
    hop(el.firstElementChild, scope);
    play('select');
    const token = (el.dataset.turn = String(Number(el.dataset.turn || 0) + 1));
    await say(who, line);
    if (!scope.cancelled && el.dataset.turn === token) el.innerHTML = rest;
  };
  const offs = [
    on(pixel, 'click', () => {
      const i = pixelTurn++ % PIXEL.length;
      answer(pixel, mouseFull(PIXEL[i]), mouseFull('wave'), 'pixel', () => t(`menu.pixel.${i + 1}`));
    }),
    on(colette, 'click', () => {
      const i = coletteTurn++ % COLETTE.length;
      answer(colette, coletteSvg(COLETTE[i]), coletteSvg('idle'), 'colette', () => t(`menu.colette.${i + 1}`));
    }),
    on(gaston, 'click', async () => {
      if (flying) return;
      flying = true;
      play('collect');
      say('gaston', () => t('menu.gaston'), 1300);
      await flyAway(gaston, scope);
      flying = false;
    }),
    on(fan, 'click', () => {
      play('deal');
      nextHand();
      clear(fan).append(...fanCards(state.settings.fourColours));
      dealFan(fan, scope);
    }),
  ];
  offs.forEach((off) => scope.onCancel(off));
  return { busy: () => flying };
}

/** Names for screen readers and the corner letters of the cards follow the language. */
function localise({ parts }, scope) {
  // i18n: menu.who.*
  const names = () => ['pixel', 'colette', 'gaston', 'fan'].forEach((id) => parts[id].setAttribute('aria-label', t(`menu.who.${id}`)));
  names();
  scope.onCancel(onLanguageChange(() => {
    names();
    clear(parts.fan).append(...fanCards(state.settings.fourColours));
  }));
}

/** The seven cards come from the table, one after the other, and open into a fan. */
export function dealFan(fan, scope, delay = 0) {
  if (reducedMotion()) return Promise.resolve();
  return stagger(fan.children, (el) => {
    const rest = getComputedStyle(el).transform;
    return [
      { transform: `translate(-20%, -170%) ${rest === 'none' ? '' : rest} rotate(-150deg) scale(.42)`, opacity: 0 },
      { transform: `translate(-6%, -60%) ${rest === 'none' ? '' : rest} rotate(-50deg) scale(.8)`, opacity: 1, offset: 0.45 },
      { transform: rest, opacity: 1 },
    ];
  }, { step: 90, delay, duration: 520, scope });
}

function createEvents(scene, scope, busy) {
  const { parts, phase } = scene;
  const inside = (el, sel) => el.querySelector(sel);
  const turn = (el, angles, ms) => animate(el, angles.map((a) => ({ transform: `rotate(${a}deg)` })), { duration: ms, easing: 'ease-in-out', scope });
  const events = {
    blink: () => Promise.all([pick([parts.pixel, parts.colette, parts.gaston])].map((el) =>
      animate(inside(el, '.ch-eyes'), [{ transform: 'none' }, { transform: 'scaleY(.08)', offset: 0.5 }, { transform: 'none' }], { duration: 190, scope }))),
    wave: () => turn(inside(parts.pixel, '.ch-arm-right'), [0, 13, -7, 11, -4, 0], 1300),
    plug: () => turn(inside(parts.pixel, '.ch-tail'), [0, -9, 5, -3, 0], 1100),
    tail: () => turn(inside(parts.colette, '.mn-tail'), [0, 9, -6, 4, 0], 1700),
    ears: () => turn(inside(parts.colette, '.ch-ears'), [0, -3, 3, 0], 420),
    steam: () => animate(parts.steam, [{ opacity: 0, transform: 'translateY(18%) scaleY(.7)' }, { opacity: 0.85, offset: 0.35 }, { opacity: 0, transform: 'translateY(-34%) scaleY(1.15)' }], { duration: 2600, easing: 'ease-out', scope }),
    peck: () => (busy() ? null : peck(parts.gaston, scope)),
    stroll: () => (busy() ? null : stroll(parts.gaston, scope)),
    drift: () => stagger(parts.clouds, (el, i) => [{ transform: 'none' }, { transform: `translateX(${i % 2 ? -34 : 42}%)` }, { transform: 'none' }], { duration: 26000, easing: 'ease-in-out', step: 0, scope }),
  };
  if (phase === 'night') {
    events.star = () => animate(parts.star, [{ opacity: 0, transform: 'rotate(24deg) translateX(-160%)' }, { opacity: 1, offset: 0.3 }, { opacity: 0, transform: 'rotate(24deg) translateX(240%)' }], { duration: 900, easing: 'ease-in', scope });
    events.glitter = () => animate(parts.glitter, [0, 1, 0.25, 1, 0.35, 0.95, 0.3, 1, 0].map((opacity) => ({ opacity })), { duration: 3400, easing: 'steps(4)', scope });
  } else {
    events.flock = () => animate(parts.flock, [{ transform: 'translate(0, 0)' }, { transform: 'translate(1080%, -70%)' }], { duration: 15000, easing: 'linear', scope });
  }
  return events;
}

/** Starts everything; intro adds the dealing of the cards and Pixel's hello. Returns {stop}. */
export function createLife(scene, { intro = false } = {}) {
  const scope = createScope();
  const say = createBubble(scene, scope);
  const { busy } = clickable(scene, say, scope);
  localise(scene, scope);
  if (intro) {
    dealFan(scene.parts.fan, scope, 900);
    setTimeout(() => { if (!scope.cancelled) say('pixel', greeting(scene.phase), 4200); }, reducedMotion() ? 200 : 1900);
  }
  if (!reducedMotion()) {
    const events = createEvents(scene, scope, busy);
    // Small things often, bigger ones now and then.
    const often = ['blink', 'blink', 'blink', 'wave', 'plug', 'tail', 'ears', 'steam', 'steam', 'peck'];
    const rare = ['stroll', scene.phase === 'night' ? 'star' : 'flock', scene.phase === 'night' ? 'glitter' : 'drift', 'steam'];
    (async () => {
      if (await wait(intro ? 3200 : 900, scope)) events.steam();
      for (let i = 1; await wait(1500 + Math.random() * 2300, scope); i += 1) {
        if (document.hidden) continue;
        Promise.resolve(events[i % 6 ? pick(often) : rare[(i / 6 - 1) % rare.length]]()).catch(() => {});
      }
    })();
  }
  return { stop: () => scope.cancel() };
}
