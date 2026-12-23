// Card back: cast-iron tree grates of the Paris boulevards, in porcelain on enamel.
// The pattern is its own image when turned, so a reversed card never gives itself away.

const FIELD = '#17408B';
const DEEP = '#0F2F6B';
const LINE = '#C9DCEB';
const RIM = '#1F6B4A';

// One square grate, 80 units wide, centred on 0,0.
function grate() {
  let slots = '';
  for (let i = 0; i < 24; i++) {
    slots += `<path d="M0-${i % 2 ? 19 : 14}V-27" transform="rotate(${i * 15})"/>`;
  }
  for (let i = 0; i < 32; i++) {
    slots += `<path d="M0-32V-37.5" transform="rotate(${i * 11.25 + 5.625})"/>`;
  }
  let corners = '';
  for (let i = 0; i < 4; i++) {
    corners += `<path d="M39 30Q31 31 30 39M39 22.5Q24 24 22.5 39" transform="rotate(${i * 90})"/>`;
  }
  return `<circle r="39" fill="${DEEP}"/><g fill="none" stroke="${LINE}" stroke-width="2.2" stroke-linecap="round">${slots}</g>
<g fill="none" stroke="${LINE}" stroke-width="1.3">${corners}<circle r="29.5"/><circle r="39"/></g>
<circle r="9.5" fill="#FFC53D"/><circle r="5.5" fill="${FIELD}"/><circle r="2" fill="${LINE}"/>`;
}

export function backArt() {
  let tiles = '';
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 2; col++) {
      tiles += `<use href="#grate" x="${60 + col * 80}" y="${60 + row * 80}"/>`;
    }
  }
  return `<defs><g id="grate">${grate()}</g></defs><rect x="8" y="8" width="184" height="344" rx="8" fill="${RIM}"/>
<rect x="13" y="13" width="174" height="334" rx="5" fill="${FIELD}" stroke="#F4F8FA" stroke-width="1.6"/>${tiles}`;
}
