// Lesson 7: the value of the cards and counting in pairs.
export default {
  id: 'points',
  trump: 13,
  steps: [
    { id: 'values', kind: 'show', view: { cards: ['T21', 'S14', 'H13', 'C12', 'D11', 'T20'], caps: 'value' } },
    {
      id: 'pairs', kind: 'show',
      view: { pairs: [['S14', 'H4'], ['D13', 'C8'], ['H12', 'T5'], ['C11', 'S2'], ['T9', 'D6']] },
    },
    {
      id: 'p1', kind: 'choice', view: { pairs: [['H13', 'S3']], hideTotals: true }, options: ['3', '4', '5'], answer: '4',
      no: { 3: 'three', 5: 'five' },
    },
    { id: 'c1', kind: 'count', cards: ['D14', 'D3', 'D11', 'D7'], pairs: [['D14', 'D3'], ['D11', 'D7']], paired: true, total: 7 },
    {
      id: 'c2', kind: 'count', cards: ['S5', 'T8', 'H13', 'T21', 'C2', 'T9'],
      pairs: [['T21', 'S5'], ['H13', 'C2'], ['T9', 'T8']], total: 10,
    },
    {
      id: 'c3', kind: 'count', cards: ['H3', 'C14', 'T4', 'S9', 'EX', 'D6', 'C12', 'T15'],
      pairs: [['EX', 'H3'], ['C14', 'D6'], ['C12', 'S9'], ['T15', 'T4']], total: 14,
    },
    {
      id: 'deck', kind: 'choice', view: { gauge: 48 }, options: ['41', '43', '53'], answer: '43',
      no: { 41: 'sub', 53: 'sub' },
    },
  ],
};
