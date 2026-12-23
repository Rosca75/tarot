// Lesson 4: ruffing, going higher, and drawing the opponents' trumps.
export default {
  id: 'trumps',
  trump: 9,
  steps: [
    {
      id: 'cut', kind: 'show',
      view: { trick: [[2, 'H9'], [3, 'H3']], hand: ['T14', 'T5', 'S7', 'C12'], lit: ['T14', 'T5'] },
    },
    {
      id: 'may1', kind: 'many', from: 'hand',
      view: { trick: [[3, 'C11']], hand: ['T17', 'T6', 'S14', 'D13'] },
      answer: ['T17', 'T6'], no: { S14: '@trump:C', D13: '@trump:C' },
    },
    {
      id: 'over', kind: 'show',
      view: { trick: [[2, 'H9'], [3, 'T10']], hand: ['T18', 'T12', 'T4', 'D11'], lit: ['T18', 'T12'] },
    },
    {
      id: 'may2', kind: 'many', from: 'hand',
      view: { trick: [[1, 'S6'], [2, 'S11'], [3, 'T9']], hand: ['T20', 'T11', 'T7', 'T2', 'H8'] },
      answer: ['T20', 'T11'], no: { T7: '@over:9', T2: '@over:9', H8: '@trump:S' },
    },
    {
      id: 'under', kind: 'many', from: 'hand',
      view: { trick: [[2, 'C7'], [3, 'T19']], hand: ['T15', 'T8', 'T3', 'D14'] },
      answer: ['T15', 'T8', 'T3'], no: { D14: 'king' },
    },
    {
      id: 'none', kind: 'many', from: 'hand',
      view: { trick: [[3, 'S10']], hand: ['H8', 'C3', 'D13', 'D5'] }, answer: ['H8', 'C3', 'D13', 'D5'], no: {},
    },
    {
      id: 'led', kind: 'many', from: 'hand',
      view: { trick: [[1, 'T9'], [2, 'T13'], [3, 'T4']], hand: ['T20', 'T16', 'T6', 'S14'] },
      answer: ['T20', 'T16'], no: { T6: '@over:13', S14: '@trumpLed' },
    },
    {
      id: 'cheap', kind: 'pick', from: 'hand',
      view: { trick: [[1, 'D13'], [2, 'D2'], [3, 'T7']], hand: ['T21', 'T9', 'T5', 'C4'] },
      answer: ['T9'], no: { T21: 'waste', T5: '@over:7', C4: '@trump:D' },
    },
    {
      id: 'game', kind: 'hand',
      hands: { 0: ['T15', 'T7', 'H13'], 1: ['H10', 'C14', 'C8'], 2: ['S12', 'H6', 'C5'], 3: ['T9', 'T5', 'D4'] },
      tricks: [
        { leader: 1, plays: ['C14', 'C5', 'T9', 'T15'], no: { T7: '@over:9', H13: '@trump:C' } },
        { leader: 0, plays: ['T7', 'C8', 'S12', 'T5'], no: { H13: 'queen' } },
        { leader: 0, plays: ['H13', 'H10', 'H6', 'D4'], winner: 0, no: {} },
      ],
    },
  ],
};
