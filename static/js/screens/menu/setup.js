// New game: who plays, how strong, how many deals. The picture on the left follows each choice.
import { h, createCleanup } from '../../ui/dom.js';
import { plaque } from '../../ui/plaque.js';
import { openDialog } from '../../ui/dialog.js';
import { t, onLanguageChange } from '../../i18n/index.js';
import { state, saveSettings } from '../../state.js';
import { navigate } from '../../app.js';
import { play } from '../../fx/sound.js';
import { animate } from '../../fx/anim.js';
import { cupSvg } from './cups.js';
import { createTablePicture } from './table-picture.js';

export const DEALS = [5, 10, 20, 0];
const NAME_MAX = 24; // same limit as internal/store

let cleanup = null;

/** The last configuration, with every value brought back to something the form can show. */
export function initialConfig(last) {
  const c = last || {};
  return {
    players: [3, 4, 5].includes(c.players) ? c.players : 4,
    level: [1, 2, 3, 4].includes(c.level) ? c.level : 2,
    deals: DEALS.includes(c.deals) ? c.deals : 5,
    coach: Boolean(c.coach),
  };
}

/** A group of radio buttons drawn as tiles; arrows and Tab work natively. */
function choice({ name, legend, className, values, value, onPick }) {
  const items = values.map(({ id, body }) => {
    const input = h('input', { type: 'radio', name: `setup-${name}`, value: id, checked: id === value, onChange: () => { play('select'); onPick(id); } });
    return h('label', { class: 'su-tile' }, input, h('span', { class: 'su-tile-face' }, body));
  });
  return h('fieldset', { class: ['su-group', className] }, h('legend', null, legend), h('div', { class: 'su-tiles' }, items));
}

const seatsIcon = (n) => `<svg viewBox="0 0 40 40" aria-hidden="true" focusable="false"><circle cx="20" cy="20" r="9.5" fill="currentColor" opacity=".32"/>${
  Array.from({ length: n }, (_, i) => {
    const a = Math.PI / 2 - (i * 2 * Math.PI) / n;
    return `<circle cx="${(20 + 14.5 * Math.cos(a)).toFixed(1)}" cy="${(20 + 14.5 * Math.sin(a)).toFixed(1)}" r="4.6" fill="${i ? 'currentColor' : '#FFC53D'}"/>`;
  }).join('')}</svg>`;

// i18n: setup.players.*
// i18n: level.*
function form(config, changed) {
  const playersHint = h('p', { class: 'su-hint' });
  const levelHint = h('p', { class: 'su-hint su-hint-level' });
  const hints = () => {
    playersHint.textContent = t(`setup.players.${config.players}`);
    levelHint.textContent = t(`level.${config.level}.description`);
  };
  const pick = (key) => (value) => { config[key] = value; hints(); changed(); };
  hints();
  const players = choice({
    name: 'players', legend: t('setup.players'), className: 'su-players', value: config.players, onPick: pick('players'),
    values: [3, 4, 5].map((id) => ({ id, body: [h('span', { class: 'su-seats-icon', html: seatsIcon(id) }), h('b', { class: 'num' }, String(id))] })),
  });
  const level = choice({
    name: 'level', legend: t('setup.level'), className: 'su-level', value: config.level, onPick: pick('level'),
    values: [1, 2, 3, 4].map((id) => ({ id, body: [h('b', null, t(`level.${id}.name`)), h('span', { html: cupSvg(id) }), h('small', null, t(`level.${id}.coffee`))] })),
  });
  const deals = choice({
    name: 'deals', legend: t('setup.deals'), className: 'su-deals', value: config.deals, onPick: pick('deals'),
    values: DEALS.map((id) => ({ id, body: h('b', { class: 'num' }, id ? String(id) : t('setup.endless')) })),
  });
  const coach = h('div', { class: 'su-coach' },
    h('label', { class: 'toggle' },
      h('input', { type: 'checkbox', role: 'switch', checked: config.coach, 'aria-describedby': 'su-coach-hint', onChange: (e) => { play('select'); config.coach = e.target.checked; changed(); } }),
      h('span', { class: 'toggle-track' }), h('b', null, t('setup.coach'))),
    h('p', { class: 'su-hint', id: 'su-coach-hint' }, t('setup.coach.hint')));
  players.append(playersHint);
  level.append(levelHint);
  return [players, level, deals, coach];
}

/** Asks what to do with the game in progress. Resolves 'new', 'resume' or undefined. */
function askReplace() {
  return openDialog({
    title: t('setup.replace.title'),
    className: 'su-replace',
    content: h('p', null, t('setup.replace.text')),
    actions: [
      { label: t('common.cancel'), variant: 'ghost' },
      { label: t('setup.replace.resume'), value: 'resume', variant: 'secondary', autofocus: true },
      { label: t('setup.replace.new'), value: 'new', variant: 'danger' },
    ],
  }).result;
}

async function start(config, name) {
  const answer = state.hasSave ? await askReplace() : 'new';
  if (!answer) return;
  await saveSettings({ playerName: name.trim(), lastConfig: { ...config } });
  if (answer === 'resume') navigate('table', { resume: true });
  else navigate('table', { config: { ...config } });
}

const back = () => navigate('menu');

function draw(root, config, model) {
  const picture = createTablePicture();
  const changed = () => picture.set(config);
  changed();
  const name = h('input', {
    class: 'input su-name-input', type: 'text', form: 'su-form', maxlength: NAME_MAX, autocomplete: 'off', spellcheck: 'false',
    placeholder: t('setup.name.placeholder'), value: model.name, onInput: (e) => { model.name = e.target.value; },
  });
  picture.el.append(
    h('button', { type: 'button', class: 'btn btn-secondary su-back', onClick: back }, h('span', { 'aria-hidden': 'true' }, '←'), ' ', t('common.back')),
    h('div', { class: 'su-foot' }, h('label', { class: 'su-name' }, h('span', null, t('setup.name')), name), h('p', { class: 'su-cast' }, t('setup.cast'))));
  const go = plaque({ label: t('setup.start'), size: 'md', className: 'su-start', attrs: { type: 'submit' } });
  const panel = h('form', {
    class: 'su-panel', id: 'su-form',
    onSubmit: (e) => { e.preventDefault(); start(config, model.name).catch((err) => console.error('start', err)); },
  }, h('h1', { class: 'su-title display' }, t('setup.title')), form(config, changed), h('div', { class: 'su-actions' }, go));
  root.replaceChildren(picture.el, panel);
  return { go, panel, picture: picture.el };
}

export function mount(root) {
  cleanup = createCleanup();
  const config = initialConfig(state.settings.lastConfig);
  const model = { name: state.settings.playerName || '' };
  const { go, panel } = draw(root, config, model);
  cleanup.add(onLanguageChange(() => draw(root, config, model)));
  animate(panel, [{ opacity: 0, transform: 'translateX(24px)' }, { opacity: 1, transform: 'none' }], 260);
  go.focus({ preventScroll: true });
}

export function unmount() {
  cleanup?.run();
  cleanup = null;
}

export const onEscape = back;
