// Statistics of the games played against the computer (Go keeps them; see docs/01 §3).
import { h } from '../../ui/dom.js';
import { t } from '../../i18n/index.js';
import { api } from '../../api.js';
import { state, setState } from '../../state.js';
import { plaque } from '../../ui/plaque.js';
import { confirm } from '../../ui/dialog.js';
import { toast } from '../../ui/toast.js';
import { characterSvg } from '../../characters/index.js';
import { navigate } from '../../app.js';
import { screen } from './shell.js';
import { overview, contracts, extras, tables } from './stats-views.js';

let generation = 0; // a late answer must not fill a screen that was left

const isEmpty = (s) => !s || (!s.totals?.deals && !s.totals?.matches);

function emptyState() {
  return h('div', { class: 'stats-empty panel' },
    h('div', { class: 'stats-mouse', html: characterSvg('mouse', 'thinking') }),
    h('h2', null, t('stats.empty.title')),
    h('p', null, t('stats.empty.text')),
    plaque({ label: t('stats.empty.play'), size: 'md', onClick: () => navigate('setup') }));
}

async function reset(box) {
  const sure = await confirm({
    title: t('stats.reset.title'), message: t('stats.reset.text'), confirmLabel: t('stats.reset.confirm'), danger: true,
  });
  if (!sure) return;
  try {
    setState({ stats: await api.ResetStats() });
    fill(box);
    toast(t('stats.reset.done'), { tone: 'success' });
  } catch (err) {
    console.error('ResetStats', err);
    toast(t('stats.error'), { tone: 'error' });
  }
}

function fill(box) {
  const s = state.stats;
  if (isEmpty(s)) {
    box.replaceChildren(emptyState());
    return;
  }
  box.replaceChildren(h('div', { class: 'stats-grid' },
    overview(s.totals), contracts(s.totals), extras(s.totals), tables(s.tables || []),
    h('div', { class: 'stats-foot' }, h('p', null, t('stats.coachNote')),
      h('button', { type: 'button', class: 'btn btn-secondary', 'data-focus': 'reset', onClick: () => reset(box) }, t('stats.reset')))));
}

async function refresh(box) {
  const mine = generation;
  try {
    const info = await api.Bootstrap();
    if (mine !== generation) return;
    setState({ stats: info.stats });
  } catch (err) {
    console.error('stats', err);
    if (mine === generation) toast(t('stats.error'), { tone: 'error' });
  }
  if (mine === generation) fill(box);
}

function render(body, cleanup) {
  generation += 1;
  cleanup.add(() => { generation += 1; });
  const box = h('div', { class: 'x-scroll stats-page', tabindex: '0', 'aria-label': t('stats.title') });
  body.append(box);
  if (state.stats) fill(box);
  refresh(box);
}

const view = screen({ title: () => t('stats.title'), render });
export const { mount, unmount, onEscape } = view;
