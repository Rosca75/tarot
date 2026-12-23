// Shared frontend state. Screens read `state`, change it with setState() and may subscribe().
// Settings go through saveSettings() so that language, sound, speed and theme apply at once.
import { api } from './api.js';
import { setLanguage } from './i18n/index.js';
import { setSpeed, speedFactor } from './fx/anim.js';
import { configureSound } from './fx/sound.js';

/** Longest player name, the same limit as internal/store. */
export const NAME_MAX = 24;

export const DEFAULT_SETTINGS = Object.freeze({
  language: '', sound: true, volume: 0.7, speed: 'normal', fourColours: false,
  playerName: '', confirmPlay: false, tableTheme: 'jardin', lessonsDone: [], lastConfig: null,
});

export const state = {
  version: '',
  settings: { ...DEFAULT_SETTINGS },
  stats: null,
  hasSave: false,
  storageOk: true, // false while Go cannot save (see ui/storage.js)
  locale: 'en',
  view: null,      // last View received from Go
  screen: null,    // name of the mounted screen
  params: null,    // params of the mounted screen
};

const listeners = new Set();

/** Calls fn(state, patch) after every change; returns the unsubscribe function. */
export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function setState(patch) {
  Object.assign(state, patch);
  for (const fn of [...listeners]) {
    try { fn(state, patch); } catch (err) { console.error('state listener', err); }
  }
}

/** Puts a settings object into effect (language, sound, animation speed, theme). */
export function applySettings(settings) {
  const next = { ...DEFAULT_SETTINGS, ...(settings || {}) };
  setLanguage(next.language || state.locale);
  setSpeed(next.speed);
  configureSound({ sound: next.sound, volume: next.volume });
  if (typeof document !== 'undefined') {
    const root = document.documentElement;
    root.dataset.theme = next.tableTheme;
    root.dataset.speed = next.speed;
    root.dataset.fourColours = String(Boolean(next.fourColours));
    root.style.setProperty('--speed', String(speedFactor()));
  }
  setState({ settings: next });
  return next;
}

/** Merges patch into the settings, applies it immediately, then persists it. */
export async function saveSettings(patch) {
  const next = applySettings({ ...state.settings, ...patch });
  try {
    const saved = await api.SaveSettings(next);
    return saved ? applySettings(saved) : next;
  } catch (err) {
    console.error('SaveSettings failed', err);
    return next;
  }
}
