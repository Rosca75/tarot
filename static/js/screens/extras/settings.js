// Settings, saved as soon as they change (state.js applies them at once).
import { h } from '../../ui/dom.js';
import { t, getLanguage, LANGUAGES } from '../../i18n/index.js';
import { state, saveSettings, NAME_MAX } from '../../state.js';
import { play, configureSound } from '../../fx/sound.js';
import { screen } from './shell.js';
import { segmented, toggle } from './controls.js';
import { themePicker, speedDemo, deckPreview } from './previews.js';
import { percent } from './stats-views.js';

let flushName = () => {};

const group = (title, ...children) => h('section', { class: 'panel set-group' }, h('h2', null, title), children);
const row = (label, hint, control, cls) => h('div', { class: ['set-row', cls] },
  h('div', { class: 'set-label' }, h('span', { class: 'set-name' }, label), hint ? h('span', { class: 'set-hint' }, hint) : null),
  h('div', { class: 'set-control' }, control));

function languageRow() {
  return row(t('settings.language'), null, segmented({
    label: t('settings.language'), focus: 'lang', value: getLanguage(),
    options: LANGUAGES.map((l) => [l, h('span', { lang: l }, t(`lang.${l}`))]), // i18n: lang.*
    onChange: (language) => saveSettings({ language }),
  }), 'is-stacked');
}

function nameRow(cleanup) {
  let timer = 0;
  const input = h('input', {
    type: 'text', class: 'input set-input', maxlength: NAME_MAX, value: state.settings.playerName,
    placeholder: t('common.you'), 'data-focus': 'name', autocomplete: 'off', spellcheck: 'false',
    'aria-label': t('settings.name'),
  });
  flushName = () => {
    clearTimeout(timer);
    const playerName = input.value.trim();
    if (playerName !== state.settings.playerName) saveSettings({ playerName });
  };
  cleanup.on(input, 'input', () => { clearTimeout(timer); timer = setTimeout(flushName, 500); });
  cleanup.on(input, 'change', flushName);
  cleanup.add(() => flushName());
  return row(t('settings.name'), t('settings.name.hint'), input);
}

function soundRows() {
  const value = h('output', { class: 'num set-volume' }, percent(state.settings.volume, 1));
  const test = h('button', { type: 'button', class: 'btn btn-secondary', 'data-focus': 'test', onClick: () => play('win') }, t('settings.sound.test'));
  const slider = h('input', {
    type: 'range', class: 'slider', min: 0, max: 100, step: 5, value: Math.round(state.settings.volume * 100),
    'aria-label': t('settings.volume'), 'data-focus': 'volume',
    onInput: (e) => {
      const volume = Number(e.target.value) / 100;
      configureSound({ volume });
      value.textContent = percent(volume, 1);
    },
    onChange: async (e) => {
      await saveSettings({ volume: Number(e.target.value) / 100 });
      play('plaque');
    },
  });
  const enable = (on) => { slider.disabled = !on; test.disabled = !on; };
  enable(state.settings.sound);
  return [
    row(t('settings.sound'), null, toggle({
      label: t('settings.sound.on'), checked: state.settings.sound, focus: 'sound',
      onChange: (sound) => { saveSettings({ sound }); enable(sound); if (sound) play('plaque'); },
    })),
    row(t('settings.volume'), null, [slider, value, test]),
  ];
}

function render(body, cleanup) {
  const s = state.settings;
  const speed = speedDemo(cleanup);
  body.append(h('div', { class: 'x-scroll set-page' }, h('div', { class: 'set-columns' },
    h('div', { class: 'set-column' },
      group(t('settings.group.general'), languageRow(), nameRow(cleanup)),
      group(t('settings.group.play'),
        row(t('settings.speed'), t('settings.speed.hint'), [segmented({
          label: t('settings.speed'), focus: 'speed', value: s.speed,
          options: ['slow', 'normal', 'fast'].map((v) => [v, t(`settings.speed.${v}`)]), // i18n: settings.speed.*
          onChange: (v) => { saveSettings({ speed: v }); speed.run(); },
        }), speed.el]),
        row(t('settings.confirm'), t('settings.confirm.hint'), toggle({
          label: t('settings.confirm.on'), checked: s.confirmPlay, focus: 'confirm',
          onChange: (confirmPlay) => saveSettings({ confirmPlay }),
        }))),
      group(t('settings.group.sound'), soundRows())),
    h('div', { class: 'set-column' },
      group(t('settings.theme'), themePicker()),
      group(t('settings.deck'), deckPreview())))));
}

const view = screen({ title: () => t('settings.title'), render });
export const { mount, unmount, onEscape } = view;
