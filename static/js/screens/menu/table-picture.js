// The table one is about to sit at, seen from above: as many seats as players, a coffee per
// opponent according to the level, Pixel at your elbow when the coach is on.
import { h } from '../../ui/dom.js';
import { t, tn } from '../../i18n/index.js';
import { characterSvg, characterIds } from '../../characters/index.js';
import { cardBack } from '../../cards/index.js';
import { rect, circle, line, times, seeded } from '../../cards/trumps-kit.js';
import { paletteOf, phaseAt } from './scene/palette.js';
import { cupAbove } from './cups.js';

const C = 220;      // centre of the 440 × 440 drawing
const TABLE = 146;  // radius of the marble
const SEAT = 168;   // distance of the portraits from the centre

/** Angle of a seat in degrees, 90 = the bottom of the picture, where the player sits. */
export const seatAngle = (seat, players) => 90 - (seat * 360) / players;

const place = (angle, distance) => {
  const a = (angle * Math.PI) / 180;
  return [C + distance * Math.cos(a), C + distance * Math.sin(a)];
};

/** Paving of the terrace: rows of setts, no two quite the same. */
function paving(P) {
  const random = seeded(2011);
  const sett = (x, y, w) => {
    const tone = random();
    return rect(x, y, w, 40, P.pave, 9) + (tone > 0.45 ? rect(x, y, w, 40, tone > 0.72 ? 'rgba(255,255,255,.13)' : 'rgba(16,26,48,.07)', 9) : '') + rect(x + 4, y + 3, w - 8, 3, 'rgba(255,255,255,.16)', 1.5);
  };
  const row = (y) => {
    let out = '';
    for (let x = -random() * 40; x < 620;) {
      const w = 36 + random() * 22;
      out += sett(x, y, w);
      x += w + 5;
    }
    return out;
  };
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 900" preserveAspectRatio="xMidYMid slice" class="su-paving" aria-hidden="true" focusable="false">' +
    rect(0, 0, 600, 900, P.paveDark) + times(21, (r) => row(r * 45 - 12)) + '</svg>';
}

function tableTop(players, level) {
  const cups = times(players - 1, (i) => {
    const angle = seatAngle(i + 1, players);
    const [x, y] = place(angle + (players === 5 ? 17 : 21), 104);
    return cupAbove(level, x, y, angle);
  });
  const [px, py] = place(118, 104);
  return circle(C + 5, C + 11, TABLE + 9, 'rgba(16,26,48,.28)') + circle(C, C, TABLE + 9, '#8A5A24') + circle(C, C, TABLE + 7, '#C08A3E') + circle(C, C, TABLE + 1, '#CBD7DF') + circle(C, C - 1.5, TABLE, '#F4F8FA') +
    line('M96 160C150 132 176 176 232 150S316 112 350 140M88 262C140 240 168 290 226 270S318 262 356 236M170 352C206 330 238 356 282 334', '#DDE5E9', 2.6) +
    circle(C, C, 78, '#1F6B4A') + circle(C, C, 72, '#267653') + line(`M${C - 62} ${C}A62 62 0 1 1 ${C - 62} ${C + 0.1}`, '#3C9069', 1.6) + cups + cupAbove(level === 1 ? 1 : 3, px, py, 160);
}

/** createTablePicture() -> { el, set({players, level, deals, coach}) } */
export function createTablePicture() {
  const P = paletteOf(phaseAt());
  const cast = [...characterIds].sort(() => Math.random() - 0.5);
  const top = h('div', { class: 'su-top' });
  const seats = h('div', { class: 'su-seats' });
  const pad = h('div', { class: 'su-pad' }, h('span', { class: 'su-pad-count' }), h('span', { class: 'su-pad-word' }));
  const pixel = h('div', { class: 'su-pixel', html: characterSvg('mouse', 'happy') });
  const deck = h('div', { class: 'su-deck' }, [0, 1, 2].map((i) => h('span', { html: cardBack(), style: { '--i': i } })));
  const round = h('div', { class: 'su-round', role: 'img' }, top, deck, pad, seats, pixel);
  let drawn = '';

  function set({ players, level, deals, coach }) {
    round.setAttribute('aria-label', t('setup.table', { players }));
    const key = `${players}-${level}`;
    if (key !== drawn) {
      top.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 440 440" aria-hidden="true" focusable="false">${tableTop(players, level)}</svg>`;
      seats.replaceChildren(...Array.from({ length: players }, (_, i) => {
        const [x, y] = place(seatAngle(i, players), SEAT);
        return h('div', { class: ['su-seat', i ? '' : 'su-seat-you'], style: { left: `${(x / 4.4).toFixed(2)}%`, top: `${(y / 4.4).toFixed(2)}%` }, html: characterSvg(i ? cast[i - 1] : 'you', i ? 'idle' : 'happy') });
      }));
      drawn = key;
    }
    pixel.hidden = !coach;
    pad.firstChild.textContent = deals ? String(deals) : '∞';
    pad.lastChild.textContent = deals ? tn('setup.deals', deals).replace(/^\d+\s*/, '') : t('setup.endless');
  }
  return { el: h('div', { class: 'su-picture' }, h('div', { class: 'su-ground', html: paving(P) }), round), set };
}
