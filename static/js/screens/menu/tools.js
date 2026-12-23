// Top right corner of the menu: language (FR DE ES EN) and sound, both effective at once.
import { h } from '../../ui/dom.js';
import { t, getLanguage, onLanguageChange } from '../../i18n/index.js';
import { state, saveSettings, subscribe } from '../../state.js';
import { play } from '../../fx/sound.js';

const ORDER = ['fr', 'de', 'es', 'en'];

const SPEAKER = '<svg viewBox="0 0 32 32" aria-hidden="true" focusable="false"><path d="M4 12h6l8-7v22l-8-7H4z" fill="currentColor"/>'
  + '<g fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"><path class="mn-sound-on" d="M22 11.500a6.5 6.5 0 0 1 0 9M25.6 7.500a12 12 0 0 1 0 17"/><path class="mn-sound-off" d="M22 12.500l7 7M29 12.500l-7 7"/></g></svg>';

/** Returns the toolbar element; tidy collects what must be undone on unmount. */
export function createTools(tidy) {
  const langs = ORDER.map((code) => h('button', {
    type: 'button', lang: code, title: t(`lang.${code}`), 'aria-label': t(`lang.${code}`),
    onClick: () => { play('select'); saveSettings({ language: code }); },
  }, code.toUpperCase()));
  const group = h('div', { class: 'mn-langs', role: 'group' }, langs);
  const sound = h('button', {
    type: 'button', class: 'mn-sound', html: SPEAKER,
    onClick: async () => { await saveSettings({ sound: !state.settings.sound }); play('select'); },
  });
  const refresh = () => {
    group.setAttribute('aria-label', t('menu.language'));
    langs.forEach((el, i) => el.setAttribute('aria-pressed', String(ORDER[i] === getLanguage())));
    const isOn = Boolean(state.settings.sound);
    sound.setAttribute('aria-pressed', String(isOn));
    sound.setAttribute('aria-label', t('menu.sound'));
    sound.title = isOn ? t('menu.soundOff') : t('menu.soundOn');
  };
  refresh();
  tidy.add(onLanguageChange(refresh));
  tidy.add(subscribe(refresh));
  return h('div', { class: 'mn-tools' }, group, sound);
}
