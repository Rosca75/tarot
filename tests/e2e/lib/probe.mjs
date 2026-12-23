// Looks for a seed giving the situation a scenario needs, by playing the first moves through the
// API. Nothing is hard-coded, so the suite survives changes of the engine or of the computers.
// No deal is ever finished here, so the statistics stay empty.
import { rpc } from './env.mjs';
import { bidOf, callOf, discardOf } from './policy.mjs';

/** Plays until the human's first card: { called, discarded, view }, or null if not the taker. */
async function toFirstCard(base, config) {
  let update = await rpc(base, 'NewGame', config);
  const seen = { called: false, discarded: false };
  for (let i = 0; i < 40 && !update.error; i += 1) {
    const view = update.view;
    if (view.awaiting === 'none') update = await rpc(base, 'Advance');
    else if (view.awaiting === 'bid') {
      if (bidOf(view) === 'pass') return null;
      update = await rpc(base, 'Bid', 'garde');
    } else if (view.awaiting === 'call') {
      seen.called = true;
      update = await rpc(base, 'Call', callOf(view));
    } else if (view.awaiting === 'discard') {
      seen.discarded = true;
      update = await rpc(base, 'Discard', discardOf(view), false);
    } else if (view.awaiting === 'announce') update = await rpc(base, 'Announce', false);
    else if (view.awaiting === 'play') return view.taker === 0 ? { ...seen, view } : null;
    else return null;
  }
  return null;
}

/** First seed whose opening satisfies want({called, discarded, view}). */
export async function findSeed(base, config, want, tries = 800) {
  for (let seed = 1; seed <= tries; seed += 1) {
    const got = await toFirstCard(base, { ...config, seed });
    await rpc(base, 'AbandonGame');
    if (got && want(got)) return seed;
  }
  throw new Error(`no seed under ${tries} gives the wanted situation (${JSON.stringify(config)})`);
}

/** First seed where the coach calls a mistake the bid of a Garde contre. */
export async function findMistakeSeed(base, config, tries = 40) {
  for (let seed = 1; seed <= tries; seed += 1) {
    let update = await rpc(base, 'NewGame', { ...config, seed });
    for (let i = 0; i < 12 && update.view.awaiting === 'none'; i += 1) update = await rpc(base, 'Advance');
    const open = update.view.awaiting === 'bid' && update.view.legalBids.includes('gardeContre');
    const verdict = open ? (await rpc(base, 'Bid', 'gardeContre')).feedback?.verdict : '';
    await rpc(base, 'AbandonGame');
    if (verdict === 'mistake') return seed;
  }
  throw new Error(`the coach never called a Garde contre a mistake in ${tries} deals`);
}
