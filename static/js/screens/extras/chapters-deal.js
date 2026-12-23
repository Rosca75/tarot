// Chapters about what happens before the first card: the cards, the deal, the bids,
// calling a king, the discard.
import { t, formatHalf } from '../../i18n/index.js';
import { h } from '../../ui/dom.js';
import { section, p, list, note, table, cards, card } from './blocks.js';

const valueRow = (ids, label, half) => [
  h('span', { class: 'ref-minis' }, ids.map((id) => card(id))), label, formatHalf(half)];

function theCards() {
  return [
    section(t('rules.cards.pack.title'), p(t('rules.cards.pack.text')),
      cards(['S14', 'S13', 'S12', 'S11', 'S10', 'S1'], t('rules.cards.pack.suit')),
      cards(['T1', 'T5', 'T10', 'T15', 'T21'], t('rules.cards.pack.trumps')),
      cards(['EX'], t('rules.cards.pack.excuse'))),
    section(t('rules.cards.oudlers.title'), p(t('rules.cards.oudlers.text')),
      cards(['T1', 'T21', 'EX'], t('rules.cards.oudlers.caption'))),
    section(t('rules.cards.values.title'), p(t('rules.cards.values.text')),
      table([t('rules.cards.values.cards'), t('rules.cards.values.name'), t('common.points')], [
        valueRow(['T1', 'T21', 'EX'], t('rules.cards.values.oudler'), 9),
        valueRow(['H14'], t('card.rank.14'), 9),
        valueRow(['D13'], t('card.rank.13'), 7),
        valueRow(['C12'], t('card.rank.12'), 5),
        valueRow(['S11'], t('card.rank.11'), 3),
        valueRow(['H7', 'T12'], t('rules.cards.values.other'), 1),
      ]),
      note(t('rules.cards.values.total'))),
  ];
}

function theDeal() {
  return [
    section(t('rules.deal.table.title'), p(t('rules.deal.table.text')),
      table([t('rules.players'), t('rules.deal.hand'), t('term.dog'), t('rules.deal.packet')], [
        ['3', '24', '6', '4'], ['4', '18', '6', '3'], ['5', '15', '3', '3'],
      ])),
    section(t('rules.deal.order.title'), p(t('rules.deal.order.text'))),
    section(t('rules.deal.sec.title'), p(t('rules.deal.sec.text')),
      cards(['T1', 'S13', 'H9', 'H4', 'D12', 'C8'], t('rules.deal.sec.caption'))),
  ];
}

function theBids() {
  const row = (bid, factor, dog) => [t(`bid.${bid}`), factor, dog]; // i18n: bid.*
  return [
    section(t('rules.bids.round.title'), p(t('rules.bids.round.text'))),
    section(t('rules.bids.table.title'),
      table([t('rules.bids.bid'), t('rules.bids.factor'), t('rules.bids.dog')], [
        row('petite', '×1', t('rules.bids.dog.shown')),
        row('garde', '×2', t('rules.bids.dog.shown')),
        row('gardeSans', '×4', t('rules.bids.dog.attack')),
        row('gardeContre', '×6', t('rules.bids.dog.defence')),
      ]),
      note(t('rules.bids.tip'))),
  ];
}

function theCall() {
  return [
    section(t('rules.call.who.title'), p(t('rules.call.who.text')),
      cards(['S14', 'H14', 'D14', 'C14'], t('rules.call.who.caption'))),
    section(t('rules.call.partner.title'), p(t('rules.call.partner.text')),
      list(t('rules.call.partner.alone'), t('rules.call.partner.reveal'))),
    section(t('rules.call.first.title'), p(t('rules.call.first.text')),
      cards([['H14', 'legal'], ['H6', 'blocked'], ['S9', 'legal'], ['T7', 'legal']], t('rules.call.first.caption'))),
  ];
}

function theDiscard() {
  return [
    section(t('rules.discard.dog.title'), p(t('rules.discard.dog.text')),
      list(t('rules.discard.dog.shown'), t('rules.discard.dog.sans'), t('rules.discard.dog.contre'))),
    section(t('rules.discard.rules.title'), p(t('rules.discard.rules.text')),
      cards([['H14', 'blocked'], ['T21', 'blocked'], ['EX', 'blocked'], ['T6', 'blocked'], ['D13', 'legal'], ['C3', 'legal']],
        t('rules.discard.rules.caption')),
      note(t('rules.discard.tip'))),
  ];
}

export const DEAL_CHAPTERS = [
  { id: 'cards', title: () => t('rules.ch.cards'), build: theCards },
  { id: 'deal', title: () => t('rules.ch.deal'), build: theDeal },
  { id: 'bids', title: () => t('rules.ch.bids'), build: theBids },
  { id: 'call', title: () => t('rules.ch.call'), build: theCall },
  { id: 'discard', title: () => t('rules.ch.discard'), build: theDiscard },
];
