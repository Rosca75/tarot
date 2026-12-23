// Visual choices of the settings: table theme, animation speed and four-colour deck.
import { h } from '../../ui/dom.js';
import { t } from '../../i18n/index.js';
import { state, saveSettings } from '../../state.js';
import { cardSvg, cardBack, cardName } from '../../cards/index.js';
import { animate } from '../../fx/anim.js';
import { play } from '../../fx/sound.js';
import { toggle } from './controls.js';

const THEMES = ['jardin', 'zinc', 'nuit'];

function themeTile(theme, pick) {
  const mat = h('span', { class: 'set-mat', 'aria-hidden': 'true' },
    ['T21', 'H13', 'EX'].map((id) => h('span', { class: 'set-mini', html: cardSvg(id, { fourColours: state.settings.fourColours }) })),
    h('span', { class: 'set-mini set-mini-back', html: cardBack() }));
  return h('button', {
    type: 'button', class: ['set-theme', `set-theme-${theme}`], 'data-focus': `theme-${theme}`,
    'aria-pressed': String(state.settings.tableTheme === theme), onClick: () => pick(theme),
  }, mat, h('span', { class: 'set-theme-name' }, t(`settings.theme.${theme}`))); // i18n: settings.theme.*
}

export function themePicker() {
  const box = h('div', { class: 'set-themes', role: 'group', 'aria-label': t('settings.theme') });
  const pick = (theme) => {
    play('flip');
    saveSettings({ tableTheme: theme });
    for (const b of box.children) b.setAttribute('aria-pressed', String(b.classList.contains(`set-theme-${theme}`)));
  };
  box.append(...THEMES.map((theme) => themeTile(theme, pick)));
  return box;
}

/** A card crossing a short rail at the chosen speed. */
export function speedDemo() {
  const chip = h('span', { class: 'set-chip', html: cardBack() });
  const el = h('span', { class: 'set-rail', 'aria-hidden': 'true' }, chip);
  const run = () => animate(chip,
    [{ left: '0px', transform: 'rotate(-12deg)' }, { left: 'calc(100% - 22px)', transform: 'rotate(8deg)' }],
    { duration: 650 });
  return { el, run };
}

export function deckPreview() {
  const row = h('div', { class: 'set-deck' });
  const draw = () => {
    const four = state.settings.fourColours;
    row.replaceChildren(...['S14', 'H14', 'C14', 'D14'].map((id) => h('span', {
      class: 'set-card', role: 'img', 'aria-label': cardName(id, t), html: cardSvg(id, { fourColours: four }),
    })));
  };
  draw();
  const control = toggle({
    label: t('settings.deck.four'), checked: state.settings.fourColours, focus: 'four',
    onChange: (fourColours) => {
      saveSettings({ fourColours });
      draw();
      // The little cards on the table themes follow the deck.
      document.querySelectorAll('.set-mat').forEach((mat) => ['T21', 'H13', 'EX'].forEach((id, i) => {
        mat.children[i].innerHTML = cardSvg(id, { fourColours });
      }));
    },
  });
  return [control, row, h('p', { class: 'set-hint' }, t('settings.deck.hint'))];
}
