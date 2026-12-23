// Lesson 2: how a trick goes and who wins it.
export default {
  id: 'tricks',
  trump: 4,
  steps: [
    {
      id: 'aim', kind: 'show', pose: 'wave',
      view: { seats: [['colette', 'taker'], ['marcel', 'defender'], ['gaston', 'defender'], ['you', 'defender']] },
    },
    { id: 'turn', kind: 'show', view: { table: [[0, 'H9'], [1, 'H2'], [2, 'H12'], [3, 'H7']] } },
    { id: 'led', kind: 'show', view: { trick: [[1, 'D8'], [2, 'D13'], [3, 'D5'], [0, 'D10']], winner: 2 } },
    {
      id: 'win1', kind: 'pick', from: 'trick', view: { trick: [[2, 'C9'], [3, 'C13'], [0, 'C4'], [1, 'C11']] },
      answer: ['C13'], no: { C9: 'led', C4: 'low', C11: 'jack' },
    },
    {
      id: 'win2', kind: 'pick', from: 'trick', view: { trick: [[3, 'H6'], [0, 'H9'], [1, 'S14'], [2, 'H3']] },
      answer: ['H9'], no: { H6: 'led', S14: 'king', H3: 'low' },
    },
    { id: 'trump', kind: 'show', view: { trick: [[1, 'S13'], [2, 'S14'], [3, 'T2'], [0, 'S6']], winner: 3 } },
    {
      id: 'win3', kind: 'pick', from: 'trick', view: { trick: [[0, 'D14'], [1, 'T8'], [2, 'D3'], [3, 'T15']] },
      answer: ['T15'], no: { D14: 'king', T8: 'eight', D3: 'low' },
    },
    {
      id: 'next', kind: 'choice', view: { trick: [[0, 'D14'], [1, 'T8'], [2, 'D3'], [3, 'T15']], winner: 3 },
      options: ['you', 'colette', 'gaston'], answer: 'gaston', no: { you: 'you', colette: 'colette' },
    },
  ],
};
