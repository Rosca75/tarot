// Lesson 10: what a deal is worth, and the bonuses.
// `deal` states the numbers of an exercise, for the test that recomputes them.
export default {
  id: 'scoring',
  trump: 18,
  steps: [
    {
      id: 'base', kind: 'show', deal: { bid: 'garde', oudlers: 2, points: 47, perDefender: 62 },
      view: { sum: [['base', '25'], ['gap', '6'], ['bid', '×2'], ['total', '62']] },
    },
    {
      id: 'gap', kind: 'choice', deal: { bid: 'petite', oudlers: 1, points: 55, gap: 4 }, view: { gauge: 55, flags: true },
      options: ['4', '14', '19'], answer: '4', no: { 14: 'two', 19: 'three' },
    },
    {
      id: 'pay', kind: 'choice', deal: { bid: 'petite', oudlers: 1, points: 55, perDefender: 29 },
      view: { sum: [['base', '25'], ['gap', '4'], ['bid', '×1'], ['total', '?']], bid: 'petite' },
      options: ['4', '29', '58'], answer: '29', no: { 4: 'base', 58: 'double' },
    },
    {
      id: 'lost', kind: 'choice', deal: { bid: 'garde', oudlers: 1, points: 48, perDefender: -56 },
      view: { sum: [['base', '25'], ['gap', '3'], ['bid', '×2'], ['total', '?']], bid: 'garde' },
      options: ['28', '44', '56'], answer: '56', no: { 28: 'mult', 44: 'sub' },
    },
    {
      id: 'bout', kind: 'choice', view: { trick: [[0, 'T1'], [1, 'D4'], [2, 'C9'], [3, 'H12']], taker: 0 },
      options: ['me', 'them'], answer: 'me', no: { them: 'them' },
    },
    { id: 'handful', kind: 'show', view: { prizes: [['simple', 20], ['double', 30], ['triple', 40]] } },
    {
      id: 'prize', kind: 'choice',
      view: { hand: ['T19', 'T17', 'T16', 'T14', 'T13', 'T10', 'T8', 'T6', 'T5', 'T2'], owner: 'marcel' },
      options: ['marcel', 'taker', 'nobody'], answer: 'taker', no: { marcel: 'marcel', nobody: 'nobody' },
    },
    {
      id: 'slam', kind: 'choice', view: { piles: [['tricks', 18]] }, options: ['20', '200', '400'], answer: '200',
      no: { 20: 'small', 400: 'announced' },
    },
  ],
};
