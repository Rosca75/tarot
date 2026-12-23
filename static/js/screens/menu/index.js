// Launch menu: a Paris street corner. The enamel plaques on the wall are the buttons.
import { h, createCleanup } from '../../ui/dom.js';
import { plaque } from '../../ui/plaque.js';
import { toast } from '../../ui/toast.js';
import { t, onLanguageChange } from '../../i18n/index.js';
import { state, setState } from '../../state.js';
import { api } from '../../api.js';
import { navigate } from '../../app.js';
import { animate, stagger, createScope, reducedMotion } from '../../fx/anim.js';
import { createScene } from './scene/index.js';
import { phaseAt } from './scene/palette.js';
import { createLife } from './life.js';
import { startParallax } from './parallax.js';
import { arrowKeys } from './keys.js';
import { createTools } from './tools.js';

let cleanup = null;
let launched = false; // the plaques only drop once per run of the application
let lastKey = '';     // the plaque last chosen: coming back, the keyboard starts from it

async function quit() {
  try {
    await api.Quit();
  } catch (err) {
    console.error('Quit', err);
    toast(t('menu.quitError'), { tone: 'error' });
  }
}

// i18n: menu.*
function entries() {
  const main = [
    state.hasSave && { key: 'resume', size: 'lg', go: () => navigate('table', { resume: true }) },
    { key: 'play', size: 'lg', go: () => navigate('setup') },
  ];
  const more = ['learn', 'rules', 'stats', 'settings'].map((key) => ({ key, size: 'sm', go: () => navigate(key) }));
  return [...main.filter(Boolean), ...more, { key: 'quit', size: 'sm', go: quit }];
}

function createNav(tidy) {
  const signs = entries().map(({ key, size, go }) => ({
    key,
    el: plaque({
      label: t(`menu.${key}`), size, className: `mn-sign mn-sign-${key}`,
      onClick: () => { lastKey = key; go(); },
    }),
  }));
  const nav = h('nav', { class: ['mn-nav', state.hasSave ? 'has-save' : ''], 'aria-label': t('common.menu') },
    signs.map(({ el }) => el));
  tidy.add(onLanguageChange(() => {
    nav.setAttribute('aria-label', t('common.menu'));
    for (const { key, el } of signs) el.setLabel(t(`menu.${key}`));
  }));
  return { nav, signs: signs.map(({ el }) => el) };
}

/** Back from a game: ask Go again whether there is something to resume, and redo the wall if it changed. */
async function refreshSave(replaceNav, scope) {
  try {
    const { hasSave, stats } = await api.Bootstrap();
    if (scope.cancelled) return;
    const changed = Boolean(hasSave) !== state.hasSave;
    setState({ hasSave: Boolean(hasSave), stats });
    if (changed) replaceNav();
  } catch (err) {
    console.error('Bootstrap', err);
  }
}

/** Plaques fall from above, bounce on their screws and swing to a stop; the lowest goes first. */
function dropPlaques(signs, scope) {
  const list = [...signs].reverse();
  stagger(list, (_, i) => {
    const tilt = i % 2 ? 1 : -1;
    return [
      { transform: `translateY(-105vh) rotate(${tilt * 5}deg)`, easing: 'cubic-bezier(.5,0,.9,.6)' },
      { transform: `translateY(0) rotate(${tilt * 2}deg)`, offset: 0.36, easing: 'ease-out' },
      { transform: `translateY(-13px) rotate(${tilt * -4.6}deg)`, offset: 0.48, easing: 'ease-in' },
      { transform: `translateY(0) rotate(${tilt * 3.4}deg)`, offset: 0.6, easing: 'ease-in-out' },
      { transform: `rotate(${tilt * -2}deg)`, offset: 0.74, easing: 'ease-in-out' },
      { transform: `rotate(${tilt}deg)`, offset: 0.87, easing: 'ease-in-out' },
      { transform: 'none' },
    ];
  }, { step: 95, delay: 180, duration: 1350, easing: 'linear', scope });
}

/** Installs the scene for the current hour and rebuilds it when the light changes. */
function installScene(root, first, tidy) {
  let live = null;
  const build = (intro) => {
    live?.stop();
    const scene = createScene({ title: t('app.title'), fourColours: state.settings.fourColours });
    const old = root.querySelector('.mn-scene');
    if (old) old.replaceWith(scene.el); else root.append(scene.el);
    const life = createLife(scene, { intro });
    const stopParallax = startParallax(root, scene.layers);
    live = { phase: scene.phase, stop() { life.stop(); stopParallax(); } };
  };
  build(first);
  const timer = setInterval(() => { if (phaseAt() !== live.phase) build(false); }, 60000);
  tidy.add(() => { clearInterval(timer); live.stop(); });
}

function focusLast(signs) {
  signs.find((el) => el.classList.contains(`mn-sign-${lastKey}`))?.focus({ preventScroll: true });
}

export function mount(root) {
  cleanup = createCleanup();
  const scope = createScope();
  cleanup.add(() => scope.cancel());
  const first = !launched;
  launched = true;
  let { nav, signs } = createNav(cleanup);
  root.append(nav, createTools(cleanup));
  installScene(root, first, cleanup);
  if (first && !reducedMotion()) {
    const drop = createScope();
    dropPlaques(signs, drop);
    // Whoever is in a hurry gets the plaques in place at the first key or click.
    for (const type of ['pointerdown', 'keydown']) cleanup.on(document, type, () => drop.cancel(), { once: true });
    cleanup.add(() => drop.cancel());
  } else animate(nav, [{ opacity: 0 }, { opacity: 1 }], { duration: 200, scope });
  cleanup.on(document, 'keydown', (e) => arrowKeys(root, signs)(e));
  if (first) return;
  focusLast(signs);
  refreshSave(() => {
    const fresh = createNav(cleanup);
    nav.replaceWith(fresh.nav);
    ({ nav, signs } = fresh);
    focusLast(signs);
  }, scope);
}

export function unmount() {
  cleanup?.run();
  cleanup = null;
}
