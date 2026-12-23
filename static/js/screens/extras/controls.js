// Small form controls shared by the calculator and the settings.
import { h } from '../../ui/dom.js';
import { t } from '../../i18n/index.js';
import { play } from '../../fx/sound.js';

export const field = (label, control) =>
  h('div', { class: 'x-field' }, h('span', { class: 'x-field-name' }, label), control);

/** Exclusive choice. options: [[value, content], …]; focus: stable id kept across redraws. */
export function segmented({ label, options, value, onChange, focus }) {
  const buttons = options.map(([v, content], i) => h('button', {
    type: 'button', 'aria-pressed': String(v === value), 'data-focus': `${focus}-${i}`,
    onClick: () => {
      buttons.forEach((b, j) => b.setAttribute('aria-pressed', String(i === j)));
      play('tick');
      onChange(v);
    },
  }, content));
  return h('div', { class: 'segmented', role: 'group', 'aria-label': label }, buttons);
}

export function stepper({ label, value, min, max, onChange, focus }) {
  let current = value;
  const out = h('output', { class: 'num' }, String(current));
  const buttons = [-1, 1].map((step) => h('button', {
    type: 'button', 'data-focus': `${focus}${step}`,
    'aria-label': t(step < 0 ? 'rules.calc.less' : 'rules.calc.more', { what: label }),
    onClick: () => move(step),
  }, step < 0 ? '−' : '+'));
  // The end buttons stay focusable, so that the keyboard does not lose its place.
  const limits = () => buttons.forEach((b, i) => b.setAttribute('aria-disabled', String(current === (i ? max : min))));
  function move(step) {
    const next = Math.min(max, Math.max(min, current + step));
    if (next === current) return;
    current = next;
    out.textContent = String(current);
    limits();
    play('tick');
    onChange(current);
  }
  limits();
  return h('span', { class: 'x-stepper' }, buttons[0], out, buttons[1]);
}

export function toggle({ label, checked, onChange, focus }) {
  const input = h('input', {
    type: 'checkbox', checked, 'data-focus': focus,
    onChange: (e) => { play('tick'); onChange(e.target.checked); },
  });
  return h('label', { class: 'toggle' }, input, h('span', { class: 'toggle-track' }), h('span', null, label));
}
