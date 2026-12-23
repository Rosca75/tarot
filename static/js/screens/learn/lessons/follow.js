// Lesson 3: following suit, then a first mini-hand without trumps.
export default {
  id: 'follow',
  trump: 2,
  steps: [
    {
      id: 'rule', kind: 'show',
      view: { trick: [[3, 'H8']], hand: ['T10', 'S12', 'H14', 'H11', 'H4', 'C7'], lit: ['H14', 'H11', 'H4'] },
    },
    {
      id: 'may1', kind: 'many', from: 'hand',
      view: { trick: [[1, 'D9'], [2, 'D5'], [3, 'D10']], hand: ['T16', 'S14', 'C10', 'D13', 'D6', 'D2'] },
      answer: ['D13', 'D6', 'D2'], no: { S14: '@follow:D', C10: '@follow:D', T16: 'trump' },
    },
    {
      id: 'beat', kind: 'pick', from: 'hand',
      view: { trick: [[1, 'C10'], [2, 'C13'], [3, 'C5']], hand: ['H14', 'C14', 'C12', 'C3'] },
      answer: ['C14'], no: { C12: 'knight', C3: 'low', H14: '@follow:C' },
    },
    {
      id: 'spare', kind: 'pick', from: 'hand',
      view: { trick: [[1, 'S4'], [2, 'S14'], [3, 'S7']], hand: ['S13', 'S10', 'S2', 'C12'] },
      answer: ['S2'], no: { S13: 'queen', S10: 'ten', C12: '@follow:S' },
    },
    {
      id: 'cut', kind: 'many', from: 'hand',
      view: { trick: [[2, 'D4'], [3, 'T5']], hand: ['T12', 'S9', 'D11', 'D6'] },
      answer: ['D11', 'D6'], no: { T12: 'trump', S9: '@follow:D' },
    },
    {
      id: 'game', kind: 'hand',
      hands: { 0: ['S14', 'S4', 'D11'], 1: ['S11', 'D8', 'C10'], 2: ['S6', 'D3', 'H12'], 3: ['S9', 'S13', 'D10'] },
      tricks: [
        { leader: 3, plays: ['S9', 'S14', 'S11', 'S6'], no: { S4: 'low', D11: '@follow:S' } },
        { leader: 0, plays: ['D11', 'D8', 'D3', 'D10'], no: { S4: 'low' } },
        { leader: 0, plays: ['S4', 'C10', 'H12', 'S13'], winner: 3, no: {} },
      ],
    },
  ],
};
