// Coach mode: Pixel in a side panel. What is going on, a hint on request, a word after a
// mistake or a fine move, the points of each side and the trumps already played.
import { h } from '../../ui/dom.js';
import { t, tn, formatHalf } from '../../i18n/index.js';
import { characterSvg } from '../../characters/index.js';
import { animate } from '../../fx/anim.js';
import { isOudler, isTrump, rankOf } from './cards.js';
import { actionText, reasonTexts } from './advice.js';
import { createScale } from './scale.js';

/** Which explanation fits the moment. i18n: see table.coach.phase.* */
function phaseKey(view) {
  if (view.phase === 'playing' || view.phase === 'trickDone') {
    if (view.taker === 0) return 'attack';
    if (view.iAmPartner) return 'partner';
    return 'defence';
  }
  if (view.phase === 'discarding') return view.taker === 0 ? 'discard' : 'dog';
  if (view.phase === 'announcing') return 'slam';
  return { bidding: 'bid', calling: 'call', scored: 'scored', matchOver: 'scored', cancelled: 'redeal' }[view.phase] || 'deal';
}

function trumpBoard() {
  const cells = Array.from({ length: 21 }, (_, i) => h('li', { class: 'num' }, String(i + 1)));
  const left = h('p', { class: 'tb-coach-left' });
  const el = h('section', { class: 'tb-coach-trumps' }, h('h3', null, t('table.coach.trumps')), h('ol', null, cells), left);
  return {
    el,
    render(view) {
      const seen = new Set((view.coach?.trumpsSeen || []).map(rankOf));
      const mine = new Set(view.hand.filter(isTrump).map(rankOf));
      cells.forEach((c, i) => {
        const state = mine.has(i + 1) ? 'mine' : seen.has(i + 1) ? 'seen' : 'out';
        c.className = `num is-${state}`;
        c.title = t(`table.coach.trump.${state}`); // i18n: table.coach.trump.*
      });
      left.textContent = tn('table.coach.left', 21 - new Set([...seen, ...mine]).size);
    },
  };
}

/** What matters in the hand before play starts: oudlers, trumps and kings. */
function handFacts(view) {
  const kings = view.hand.filter((c) => !isTrump(c) && rankOf(c) === 14).length;
  return [tn('table.oudlers', view.hand.filter(isOudler).length), tn('table.coach.count.trumps', view.hand.filter(isTrump).length), kings ? tn('table.coach.count.kings', kings) : ''].filter(Boolean);
}

export function createCoach({ hint, place }) {
  const face = h('div', { class: 'tb-coach-face' });
  const phase = h('p', { class: 'tb-coach-phase' });
  const speech = h('div', { class: 'tb-coach-speech', 'aria-live': 'polite', hidden: true });
  const ask = h('button', { type: 'button', class: 'btn btn-primary tb-coach-ask', 'aria-keyshortcuts': 'h', onClick: hint }, t('table.coach.ask'), h('kbd', null, 'H'));
  const scale = createScale();
  const sides = h('div', { class: 'tb-coach-sides' });
  const points = h('section', { class: 'tb-coach-points' }, h('h3', null, t('table.coach.points')), sides, scale.el);
  const secret = h('p', { class: 'tb-coach-secret' }, t('table.coach.secret'));
  const facts = h('ul', null);
  const mine = h('section', { class: 'tb-coach-mine' }, h('h3', null, t('table.coach.mine')), facts);
  const trumps = trumpBoard();
  const el = h('aside', { class: 'tb-coach', 'aria-label': t('character.mouse.name') },
    h('div', { class: 'tb-coach-head' }, face, phase), h('div', { class: 'tb-coach-scroll' }, speech, mine, points, secret, trumps.el), ask);
  let mood = '';

  function setMood(next) {
    if (next === mood) return;
    mood = next;
    face.innerHTML = characterSvg('mouse', next);
  }

  function talk(tone, title, lines, extra) {
    speech.className = `tb-coach-speech is-${tone}`;
    speech.replaceChildren(h('b', null, title), ...lines.map((l) => h('p', null, l)), ...(extra ? [extra] : []));
    speech.hidden = false;
    speech.parentElement.scrollTop = 0;
    animate(speech, [{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], 200);
  }
  const hush = () => { speech.hidden = true; };

  function render(view, active) {
    phase.textContent = t(`table.coach.phase.${phaseKey(view)}`); // i18n: table.coach.phase.*
    ask.disabled = !active;
    if (!mood) setMood('idle');
    const c = view.coach;
    const before = ['bidding', 'calling', 'discarding', 'dogReveal', 'announcing'].includes(view.phase);
    const playing = c && !before;
    mine.hidden = !before;
    if (before) facts.replaceChildren(...handFacts(view).map((text) => h('li', null, text)));
    points.hidden = !playing || !c.sidesKnown;
    secret.hidden = !playing || c.sidesKnown;
    trumps.el.hidden = !playing && !before;
    if (!trumps.el.hidden) trumps.render(view);
    if (points.hidden) return;
    scale.set({ attackPoints: c.attackPoints, defencePoints: c.defencePoints, target: c.target });
    sides.replaceChildren(
      h('span', { class: 'is-attack' }, t('table.attack'), ' ', h('b', { class: 'num' }, formatHalf(c.attackPoints)), h('small', null, tn('table.oudlers', c.attackOudlers))),
      h('span', { class: 'is-defence' }, t('table.defence'), ' ', h('b', { class: 'num' }, formatHalf(c.defencePoints))));
  }

  function showHint(answer, view) {
    setMood('happy');
    const text = actionText(answer);
    const lines = reasonTexts(answer.reasons, view);
    const button = answer.kind === 'discard' ? h('button', { type: 'button', class: 'btn btn-secondary', onClick: () => place(answer) }, t('table.coach.place')) : null;
    talk('hint', text || t('table.coach.noHint'), lines, button);
  }

  /** After an action: mistakes and fine moves are commented, the rest only gets a nod. */
  function showFeedback(f, view) {
    if (!f) { hush(); return; }
    if (f.verdict === 'mistake') {
      setMood('thinking');
      const better = actionText(f.best);
      talk('mistake', better ? t('table.coach.better', { action: better }) : t('table.coach.mistake'), reasonTexts(f.reasons, view));
      return;
    }
    setMood(f.verdict === 'great' ? 'happy' : 'idle');
    const lines = f.verdict === 'great' ? reasonTexts(f.reasons, view) : [];
    if (f.verdict === 'great') talk('great', t('table.coach.great'), lines);
    else hush();
  }

  return { el, render, showHint, showFeedback, hush, setMood };
}
