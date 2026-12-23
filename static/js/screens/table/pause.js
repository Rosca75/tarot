// Pause menu (Escape): go on, look at the scores or the rules, the settings one wants during a
// game, and leave. The game is saved after every step, so leaving loses nothing.
import { h } from '../../ui/dom.js';
import { t, getLanguage, LANGUAGES } from '../../i18n/index.js';
import { openDialog, confirm } from '../../ui/dialog.js';
import { toast } from '../../ui/toast.js';
import { state, saveSettings } from '../../state.js';
import { play } from '../../fx/sound.js';
import { segmented, toggle } from '../extras/controls.js';
import { showScores } from './scores.js';

const row = (label, control) => h('div', { class: 'tb-set' }, h('span', { class: 'tb-set-name' }, label), control);

function settings(reopen) {
  const s = state.settings;
  const volume = h('input', {
    type: 'range', class: 'slider', min: '0', max: '1', step: '0.05', value: String(s.volume), 'aria-label': t('settings.volume'),
    onChange: async (e) => { await saveSettings({ volume: Number(e.target.value), sound: Number(e.target.value) > 0 }); play('play'); },
  });
  // i18n: settings.speed.*
  // i18n: settings.theme.*
  return h('div', { class: 'tb-sets' },
    row(t('settings.speed'), segmented({ label: t('settings.speed'), focus: 'speed', value: s.speed, options: ['slow', 'normal', 'fast'].map((v) => [v, t(`settings.speed.${v}`)]), onChange: (speed) => saveSettings({ speed }) })),
    row(t('settings.group.sound'), h('div', { class: 'tb-set-sound' }, toggle({ label: t('settings.sound.on'), checked: s.sound, focus: 'sound', onChange: (sound) => saveSettings({ sound }) }), volume)),
    row(t('settings.theme'), segmented({ label: t('settings.theme'), focus: 'theme', value: s.tableTheme, options: ['jardin', 'zinc', 'nuit'].map((v) => [v, t(`settings.theme.${v}`)]), onChange: (tableTheme) => saveSettings({ tableTheme }) })),
    row(t('settings.confirm'), toggle({ label: t('settings.confirm.on'), checked: s.confirmPlay, focus: 'confirm', onChange: (confirmPlay) => saveSettings({ confirmPlay }) })),
    row(t('settings.language'), segmented({ label: t('settings.language'), focus: 'language', value: getLanguage(), options: LANGUAGES.map((v) => [v, v.toUpperCase()]), onChange: async (language) => { await saveSettings({ language }); reopen(); } })));
}

/** The rules screen, shown in a dialog so that the game stays where it is. */
export async function showRules() {
  try {
    const rules = await import('../extras/rules.js');
    const host = h('div', { class: 'screen screen-rules tb-rules' });
    const dialog = openDialog({ title: t('common.rules'), content: host, className: 'tb-rules-dialog', actions: [{ label: t('table.pause.back'), variant: 'primary' }], onClose: () => rules.unmount() });
    rules.mount(host);
    return dialog.result;
  } catch (err) {
    console.error('rules', err);
    toast(t('app.loadError'), { tone: 'error' });
    return undefined;
  }
}

/** view(): the current view; actions: {leave(), finish(), over(), closed()}. */
export function openPause(view, actions) {
  let dialog = null;
  const go = (fn) => () => { play('select'); fn(); };
  const finish = async () => {
    if (await confirm({ title: t('table.finish.title'), message: t('table.finish.text'), confirmLabel: t('table.finish.confirm') })) { dialog.close(); actions.finish(); }
  };
  const over = actions.over(); // nothing is saved any more: neither the button nor the promise
  const endless = !over && !view().config.deals && view().history.length > 0;
  const button = (label, onClick, variant = 'secondary') => h('button', { type: 'button', class: ['btn', `btn-${variant}`], onClick: go(onClick) }, label);
  const content = h('div', { class: 'tb-pause' },
    h('div', { class: 'tb-pause-main' },
      h('button', { type: 'button', class: 'btn btn-primary', autofocus: true, onClick: go(() => dialog.close()) }, t('table.pause.back')),
      button(t('table.scores'), () => showScores(view())),
      button(t('common.rules'), showRules),
      endless ? button(t('table.finish'), finish) : null,
      button(t('table.pause.leave'), () => { dialog.close(); actions.leave(); }),
      over ? null : h('p', { class: 'tb-soft' }, t(state.storageOk ? 'table.pause.saved' : 'error.notSaved'))),
    settings(() => { dialog.close(); openPause(view, actions); }));
  dialog = openDialog({ title: t('table.pause.title'), content, className: 'tb-pause-dialog', onClose: actions.closed });
  return dialog;
}
