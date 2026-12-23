// Lesson 9: the auction and judging a hand of 18 cards.
const BIDS = ['pass', 'petite', 'garde'];

export default {
  id: 'bids',
  trump: 16,
  steps: [
    { id: 'ladder', kind: 'show', view: { bids: ['petite', 'garde', 'gardeSans', 'gardeContre'] } },
    {
      id: 'higher', kind: 'choice', view: { said: [['marcel', 'garde']] }, options: ['petite', 'garde', 'gardeSans'],
      answer: 'gardeSans', no: { petite: 'lower', garde: 'same' },
    },
    {
      id: 'look', kind: 'show',
      view: {
        hand: ['T21', 'T18', 'T16', 'T14', 'T11', 'T9', 'T6', 'T3', 'S14', 'S12', 'S5', 'H14', 'H10', 'H4',
          'C9', 'C2', 'D11', 'D7'],
        lit: ['T21', 'T18', 'T16', 'T14', 'T11', 'T9', 'T6', 'T3', 'S14', 'H14'],
      },
    },
    {
      id: 'weak', kind: 'choice', options: BIDS, answer: 'pass', no: { petite: 'bid', garde: 'bid' },
      view: {
        hand: ['T12', 'T9', 'T4', 'S9', 'S8', 'S5', 'S2', 'H13', 'H10', 'H7', 'H6', 'H3', 'C10', 'C9', 'C4',
          'D10', 'D7', 'D5'],
      },
    },
    {
      id: 'medium', kind: 'choice', options: BIDS, answer: 'petite', no: { pass: 'shy', garde: 'bold' },
      view: {
        hand: ['T21', 'T17', 'T13', 'T12', 'T8', 'T5', 'T2', 'S14', 'S13', 'S6', 'H12', 'H9', 'H5',
          'C13', 'C11', 'C7', 'D8', 'D4'],
      },
    },
    {
      id: 'strong', kind: 'choice', options: BIDS, answer: 'garde', no: { pass: 'shy', petite: 'modest' },
      view: {
        hand: ['T21', 'T19', 'T18', 'T17', 'T13', 'T10', 'T7', 'T4', 'T1', 'S14', 'S13', 'S9', 'S4',
          'H12', 'H8', 'H2', 'C6', 'D3'],
      },
    },
    {
      id: 'sans', kind: 'choice', view: { piles: [['dog', 6]] }, options: ['take', 'mine', 'theirs'], answer: 'mine',
      no: { take: 'take', theirs: 'theirs' },
    },
  ],
};
