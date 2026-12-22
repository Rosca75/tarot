// The only file that touches window.go (CLAUDE.md rule 4).
// Under Wails the calls go to window.go.main.App; under the devserver to POST /api/<Method>.
// Use either `api.NewGame(config)` / `api.newGame(config)` or the named exports.

const inWails = () => Boolean(
  window.runtime || window.wails ||
  location.protocol === 'wails:' || location.hostname === 'wails.localhost');

const bound = () => window.go?.main?.App;

let bridgePromise = null;

/** Resolves to the Wails App object, or null when we must use HTTP. Decided once. */
function bridge() {
  if (bound()) return Promise.resolve(bound());
  if (!bridgePromise) {
    // Wails injects window.go asynchronously on some platforms: poll for a short while.
    const deadline = Date.now() + (inWails() ? 5000 : 150);
    bridgePromise = new Promise((resolve) => {
      const poll = () => {
        if (bound() || Date.now() >= deadline) resolve(bound() || null);
        else setTimeout(poll, 25);
      };
      poll();
    });
  }
  return bridgePromise;
}

async function post(method, args) {
  const res = await fetch(`/api/${method}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(args),
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`${method}: HTTP ${res.status} ${text}`.trim());
  return text ? JSON.parse(text) : null;
}

/** Calls one Go method. Rejects only on transport failures, never on rule errors. */
async function call(method, ...args) {
  const app = await bridge();
  if (app) {
    if (typeof app[method] !== 'function') throw new Error(`${method}: not bound`);
    return app[method](...args);
  }
  return post(method, args);
}

export const Bootstrap = () => call('Bootstrap');
export const SaveSettings = (settings) => call('SaveSettings', settings);
export const NewGame = (config) => call('NewGame', config);
export const ResumeGame = () => call('ResumeGame');
export const GetView = () => call('GetView');
export const Advance = () => call('Advance');
export const Bid = (bid) => call('Bid', bid);
export const Call = (card) => call('Call', card);
export const Discard = (cards, chelem = false) => call('Discard', cards, Boolean(chelem));
export const Announce = (chelem) => call('Announce', Boolean(chelem));
export const Play = (card, poignee = '') => call('Play', card, poignee || '');
export const NextDeal = () => call('NextDeal');
export const AbandonGame = () => call('AbandonGame');
export const Hint = () => call('Hint');
export const ResetStats = () => call('ResetStats');
export const Quit = () => call('Quit');

export const api = {
  Bootstrap, SaveSettings, NewGame, ResumeGame, GetView, Advance, Bid, Call, Discard,
  Announce, Play, NextDeal, AbandonGame, Hint, ResetStats, Quit,
  bootstrap: Bootstrap, saveSettings: SaveSettings, newGame: NewGame, resumeGame: ResumeGame,
  getView: GetView, advance: Advance, bid: Bid, call: Call, discard: Discard,
  announce: Announce, play: Play, nextDeal: NextDeal, abandonGame: AbandonGame, hint: Hint,
  resetStats: ResetStats, quit: Quit,
};
export default api;
