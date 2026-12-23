// Coach mode: Pixel in a side panel. What is going on, a hint on request, a word after a
// mistake or a fine move, the points of each side and the trumps already played.
import { h } from '../../ui/dom.js';
import { t } from '../../i18n/index.js';
import { characterSvg } from '../../characters/index.js';
import { animate } from '../../fx/anim.js';
import { actionText, feedbackLines, phaseText, reasonTexts } from './advice.js';
import { handFacts, pointsBoard, trumpBoard } from './coach-boards.js';

const BEFORE = ['bidding', 'calling', 'discarding', 'announcing'];

export function createCoach({ hint, place }) {
  const face = h('div', { class: 'tb-coach-face' });
  const phase = h('p', { class: 'tb-coach-phase' });
  const speech = h('div', { class: 'tb-coach-speech', 'aria-live': 'polite', hidden: true });
  const ask = h('button', { type: 'button', class: 'btn btn-primary tb-coach-ask', 'aria-keyshortcuts': 'h', onClick: hint }, t('table.coach.ask'), h('kbd', null, 'H'));
  const points = pointsBoard();
  const secret = h('p', { class: 'tb-coach-secret' }, t('table.coach.secret'));
  const facts = h('ul', null);
  const mine = h('section', { class: 'tb-coach-mine' }, h('h3', null, t('table.coach.mine')), facts);
  const trumps = trumpBoard();
  const scroll = h('div', { class: 'tb-coach-scroll' }, speech, mine, secret, trumps.el);
  const el = h('aside', { class: 'tb-coach', 'aria-label': t('character.mouse.name') },
    h('div', { class: 'tb-coach-head' }, face, phase), h('div', { class: 'tb-coach-middle' }, scroll), points.el, ask);
  let mood = '';
  let last = null;  // what is being said, to say it again in another language
  let worst = null; // costliest card of the deal, for the result: { trick, best, points }

  function setMood(next) {
    if (next === mood) return;
    mood = next;
    face.innerHTML = characterSvg('mouse', next);
  }

  /** A shadow at the bottom of the scrolling part while there is more to read. */
  const more = () => scroll.parentElement.classList.toggle('has-more', scroll.scrollTop + scroll.clientHeight < scroll.scrollHeight - 6);
  scroll.addEventListener('scroll', more, { passive: true });

  function unfold(button, rest) {
    button.remove();
    for (const p of rest) p.hidden = false;
    rest[0].tabIndex = -1; // the keyboard goes on from here
    rest[0].focus({ preventScroll: true });
    more();
  }

  /** The first `keep` lines, and the others behind a button when they would fill the panel. */
  function fold(keep) {
    const rest = [...speech.querySelectorAll('p')].slice(keep);
    if (!rest.length || !scroll.clientHeight || speech.offsetHeight < scroll.clientHeight * 0.75) return;
    const open = h('button', { type: 'button', class: 'tb-coach-more', onClick: () => unfold(open, rest) }, t('table.coach.more'));
    for (const p of rest) p.hidden = true;
    rest[0].before(open);
  }

  function talk(tone, title, lines, { extra, keep = 1 } = {}) {
    speech.className = `tb-coach-speech is-${tone}`;
    speech.replaceChildren(h('b', null, title), ...(extra ? [extra] : []), ...lines.map((l) => h('p', null, l)));
    speech.hidden = false;
    el.classList.add('is-talking');
    fold(keep);
    scroll.scrollTop = 0;
    more();
    animate(speech, [{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], 200);
  }

  function hush() {
    last = null;
    speech.hidden = true;
    el.classList.remove('is-talking');
  }

  function render(view, active) {
    phase.textContent = phaseText(view);
    ask.disabled = !active;
    if (!mood) setMood('idle');
    const before = BEFORE.includes(view.phase);
    const playing = view.coach && !before;
    if (before && view.phase === 'bidding') worst = null;
    mine.hidden = !before;
    if (before) facts.replaceChildren(...handFacts(view).map((text) => h('li', null, text)));
    points.el.hidden = !playing || !view.coach.sidesKnown;
    secret.hidden = !playing || view.coach.sidesKnown;
    trumps.el.hidden = !playing && !before;
    if (!trumps.el.hidden) trumps.render(view);
    if (!points.el.hidden) points.render(view);
    more();
  }

  function showHint(answer, view) {
    last = { show: 'hint', answer, view };
    setMood('happy');
    const extra = answer.kind === 'discard' ? h('button', { type: 'button', class: 'btn btn-secondary', onClick: () => place(answer) }, t('table.coach.place')) : null;
    talk('hint', actionText(answer) || t('table.coach.noHint'), reasonTexts(answer.reasons, view), { extra });
  }

  /**
   * After an action: mistakes and fine moves are commented, the rest only gets a nod. Praise is
   * for what the player found alone: following the advice (advised) gets a smile, no more.
   */
  function showFeedback(f, view, { advised = false } = {}) {
    if (!f || advised) { hush(); setMood(advised ? 'happy' : 'idle'); return; }
    if (f.verdict === 'mistake') {
      setMood('thinking');
      const cost = f.reasons.find((r) => r.code === 'cost')?.params.points || 0;
      if (f.kind === 'play' && cost > (worst?.points || 0)) worst = { trick: view.trick.number, best: f.best, points: cost };
      talk('mistake', t('table.coach.mistake'), feedbackLines(f, view), { keep: 2 });
    } else if (f.verdict === 'great') {
      setMood('happy');
      talk('great', t('table.coach.great'), reasonTexts(f.reasons, view));
    } else {
      setMood('idle');
      hush();
      return;
    }
    last = { show: 'feedback', answer: f, view };
  }

  return {
    el, render, showHint, showFeedback, hush, setMood,
    wait: () => { ask.disabled = true; }, // the action is sent: nothing to ask until the next render
    worst: () => worst,
    memory: () => ({ last, worst }),
    recall(kept) {
      if (kept.last) (kept.last.show === 'hint' ? showHint : showFeedback)(kept.last.answer, kept.last.view);
      worst = kept.worst;
    },
  };
}
