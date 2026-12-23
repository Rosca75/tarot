// Top line (menu, deal number, contract, scores) and the strip just above the hand
// (the human's own plate, what is expected now, last trick and hint).
import { h } from '../../ui/dom.js';
import { t } from '../../i18n/index.js';
import { play } from '../../fx/sound.js';
import { animate } from '../../fx/anim.js';
import { createPlate } from './contract.js';
import { statusText } from './status.js';

const ICONS = {
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  scores: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6"/>',
  last: '<path d="M4 9a8 8 0 1 1-.6 5M4 4v5h5"/>',
  hint: '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.600 10.800c.7.600 1.100 1.300 1.100 2.200h5c0-.900.400-1.600 1.100-2.200A6 6 0 0 0 12 3z"/>',
  coach: '<path d="M4 5h16v11h-8l-5 4v-4H4zM8 9h8M8 12h5"/>',
};
const icon = (name) => h('span', { class: 'tb-icon', html: `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ICONS[name]}</svg>` });

function tool(name, text, onClick, extra = {}) {
  return h('button', { type: 'button', class: ['tb-tool', `is-${name}`], onClick: () => { play('select'); onClick(); }, title: text, ...extra },
    icon(name), h('span', { class: 'tb-tool-text' }, text));
}

export function createHud(actions) {
  const deal = h('span', { class: 'tb-deal num' });
  const plate = createPlate(actions.contract);
  const coach = tool('coach', t('character.mouse.name'), actions.toggleCoach, { 'aria-pressed': 'true' });
  const el = h('header', { class: 'tb-bar' },
    h('div', { class: 'tb-bar-left' }, tool('menu', t('table.menu'), actions.menu, { 'aria-keyshortcuts': 'Escape' }), deal, plate.el),
    h('div', { class: 'tb-bar-right' }, tool('scores', t('table.scores'), actions.scores), coach));

  function render(view, coachOpen) {
    const n = Math.max(view.dealNumber, 1);
    deal.textContent = view.config.deals ? t('table.deal.of', { n, total: view.config.deals }) : t('table.deal.n', { n });
    plate.render(view);
    coach.hidden = !view.config.coach;
    coach.setAttribute('aria-pressed', String(coachOpen));
  }
  return { el, render };
}

export function createStrip(me, actions) {
  const status = h('p', { class: 'tb-status', role: 'status' });
  let refused = 0; // timer of the refusal shown in place of the status
  let usual = '';
  const last = tool('last', t('table.lastTrick'), actions.lastTrick);
  const hint = tool('hint', t('common.hint'), actions.hint, { 'aria-keyshortcuts': 'h' });
  const el = h('div', { class: 'tb-strip' }, me.el, status, h('div', { class: 'tb-strip-tools' }, hint, last));

  function calm() {
    if (!refused) return;
    clearTimeout(refused);
    refused = 0;
    status.classList.remove('is-refusal', 'tb-reason');
    status.textContent = usual;
  }

  /** The move is not allowed: the line that says what to do turns red and says why. */
  function refuse(text) {
    calm();
    status.textContent = text;
    status.hidden = false;
    status.classList.add('is-refusal', 'tb-reason');
    animate(status, [0, -7, 7, -5, 4, 0].map((x) => ({ transform: `translateX(${x}px)` })), { duration: 360, easing: 'ease-out' });
    refused = setTimeout(calm, 3600);
  }

  function render(view, coachOpen) {
    const mine = !['none', 'nextDeal', 'gameOver'].includes(view.awaiting);
    const text = statusText(view);
    calm();
    usual = text;
    if (status.textContent !== text) status.textContent = text;
    status.hidden = !text;
    status.classList.toggle('is-mine', mine);
    last.disabled = !view.lastTrick;
    hint.hidden = !view.config.coach || coachOpen;
    hint.disabled = !mine;
  }
  return { el, render, refuse, calm, quiet: () => { calm(); status.hidden = true; hint.disabled = true; } };
}
