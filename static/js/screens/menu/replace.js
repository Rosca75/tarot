// Starting a match erases the saved one: every screen that can start one asks here first.
import { openDialog } from '../../ui/dialog.js';
import { h } from '../../ui/dom.js';
import { t } from '../../i18n/index.js';
import { api } from '../../api.js';
import { state, setState } from '../../state.js';

/** Asks what to do with the game in progress. Resolves 'new', 'resume' or undefined. */
function ask() {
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

let pending = false; // a double click must not ask twice

/** 'new' straight away when nothing is saved, else the player's answer (undefined: do nothing). */
export async function askReplace() {
  if (pending) return undefined;
  pending = true;
  try {
    return await decide();
  } finally {
    pending = false;
  }
}

async function decide() {
  try {
    const { hasSave } = await api.Bootstrap();
    setState({ hasSave: Boolean(hasSave) });
  } catch (err) {
    console.error('Bootstrap', err); // ask on what is known
  }
  return state.hasSave ? ask() : 'new';
}
