// Boot and router. navigate(name, params) lazily imports a screen module, which exports
// mount(root, params), unmount() and optionally onEscape(). Each mount gets a fresh root.
import { api } from './api.js';
import { state, setState, applySettings, DEFAULT_SETTINGS } from './state.js';
import { t, onLanguageChange } from './i18n/index.js';
import { syncCardWords } from './cards/index.js';
import { h, clear } from './ui/dom.js';
import { plaque } from './ui/plaque.js';
import { storageNotice } from './ui/storage.js';
import { closeAllDialogs, isDialogOpen } from './ui/dialog.js';

export const SCREENS = {
  menu: '/js/screens/menu/index.js',
  setup: '/js/screens/menu/setup.js',
  table: '/js/screens/table/index.js',
  learn: '/js/screens/learn/index.js',
  rules: '/js/screens/extras/rules.js',
  stats: '/js/screens/extras/stats.js',
  settings: '/js/screens/extras/settings.js',
};

let active = null;   // the mounted screen module
let ticket = 0;      // only the latest navigate() may mount

const appRoot = () => document.getElementById('app');

function leave() {
  const screen = active;
  active = null;
  closeAllDialogs();
  try {
    Promise.resolve(screen?.unmount?.()).catch((err) => console.error('unmount', err));
  } catch (err) {
    console.error('unmount', err);
  }
}

function freshRoot(name) {
  const root = h('main', { class: ['screen', `screen-${name}`], tabindex: '-1' });
  clear(appRoot()).append(root);
  document.body.dataset.screen = name;
  return root;
}

function showError(message, label, action) {
  const root = freshRoot('error');
  const button = plaque({ label, size: 'md', onClick: action });
  root.append(h('div', { class: 'app-error', role: 'alert' }, h('p', null, message), button));
  button.focus();
}

function failed(name) {
  if (name === 'menu') showError(t('app.loadError'), t('common.retry'), () => location.reload());
  else showError(t('app.loadError'), t('common.menu'), () => navigate('menu'));
}

/** Leaves the current screen and shows `name`. Never rejects. */
export async function navigate(name, params = {}) {
  ticket += 1;
  const mine = ticket;
  try {
    if (!SCREENS[name]) throw new Error(`unknown screen "${name}"`);
    const screen = await import(SCREENS[name]);
    if (mine !== ticket) return;
    if (typeof screen.mount !== 'function') throw new Error(`screen "${name}" has no mount()`);
    leave();
    const root = freshRoot(name);
    active = screen;
    setState({ screen: name, params });
    await screen.mount(root, params);
    if (mine === ticket && !root.contains(document.activeElement) && !isDialogOpen()) root.focus({ preventScroll: true });
  } catch (err) {
    console.error(`screen "${name}"`, err);
    if (mine !== ticket) return;
    leave();
    failed(name);
  }
}

/** Mounts the current screen again (for screens that rebuild on language change). */
export const reload = () => navigate(state.screen || 'menu', state.params || {});

function onKey(e) {
  if (e.key !== 'Escape' || e.defaultPrevented || isDialogOpen()) return;
  try {
    active?.onEscape?.(e);
  } catch (err) {
    console.error('onEscape', err);
  }
}

async function fontsReady() {
  if (!document.fonts) return;
  const load = Promise.all(['16px "Bricolage Grotesque"', '32px "Shrikhand"'].map((f) => document.fonts.load(f)));
  await Promise.race([load, new Promise((r) => setTimeout(r, 1500))]).catch(() => {});
}

async function boot() {
  document.addEventListener('keydown', onKey);
  // Registered first, so that every screen redraws its cards with the new words.
  onLanguageChange(() => { document.title = t('app.title'); syncCardWords(t); });
  const guess = (navigator.language || 'en').slice(0, 2);
  setState({ locale: guess });
  applySettings(DEFAULT_SETTINGS);
  syncCardWords(t);
  let storageOk = true;
  try {
    const [info] = await Promise.all([api.Bootstrap(), fontsReady()]);
    setState({ version: info.version, stats: info.stats, hasSave: Boolean(info.hasSave), locale: info.locale || guess });
    applySettings(info.settings);
    storageOk = info.storageOk;
  } catch (err) {
    console.error('Bootstrap failed', err);
    showError(t('app.bootError'), t('common.retry'), () => location.reload());
    return;
  }
  await navigate('menu');
  storageNotice(storageOk !== false);
}

boot();
