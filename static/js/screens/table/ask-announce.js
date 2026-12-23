// Announcements: the slam before a Garde sans or contre, and the handful before one's first card.
import { h } from '../../ui/dom.js';
import { t } from '../../i18n/index.js';
import { play } from '../../fx/sound.js';

export function createSlam(view, { act }) {
  const no = h('button', { type: 'button', class: 'btn btn-primary', onClick: () => act('announce', false) }, t('table.slam.no'));
  const yes = h('button', { type: 'button', class: 'btn btn-secondary', onClick: () => act('announce', true) }, t('table.slam.announce'));
  const el = h('div', { class: 'tb-ask tb-ask-slam', role: 'group', 'aria-label': t('table.turn.announce') },
    h('h2', null, t('table.slam.title')), h('p', null, t('table.slam.hint')), h('div', { class: 'tb-ask-actions' }, no, yes));
  return {
    el, arrows: true,
    focus: () => no.focus({ preventScroll: true }),
    suggest(hint) {
      yes.classList.toggle('is-suggested', Boolean(hint?.chelem));
      no.classList.toggle('is-suggested', Boolean(hint) && !hint.chelem);
    },
  };
}

const BONUS = { simple: 20, double: 30, triple: 40 };

/** The choice is kept until the first card is played: `level` goes with it. */
export function createHandful(view) {
  let level = '';
  const options = ['', ...view.poignees];
  const buttons = options.map((name) => h('button', {
    type: 'button', 'aria-pressed': String(name === level),
    onClick: () => { play('tick'); choose(name); },
  }, name ? t('table.handful.show', { name: t(`rules.handful.${name}`), points: BONUS[name] }) : t('table.handful.none'))); // i18n: rules.handful.*
  const choose = (name) => {
    level = name;
    buttons.forEach((b, i) => b.setAttribute('aria-pressed', String(options[i] === level)));
  };
  const el = h('div', { class: 'tb-ask tb-ask-handful' },
    h('div', { title: t('table.handful.text') }, h('h2', null, t('table.handful.title')), h('p', null, t('table.handful.text'))),
    h('div', { class: 'segmented', role: 'group', 'aria-label': t('table.handful.title') }, buttons));
  return { el, get level() { return level; }, suggest() {}, save: () => level, load: choose };
}
