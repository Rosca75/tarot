// Lesson 5: what the Excuse can and cannot do.
export default {
  id: 'excuse',
  trump: 11,
  steps: [
    {
      id: 'what', kind: 'show',
      view: { trick: [[2, 'D14'], [3, 'D5']], hand: ['EX', 'D12', 'D3'], lit: ['EX', 'D12', 'D3'] },
    },
    {
      id: 'may', kind: 'many', from: 'hand',
      view: { trick: [[1, 'S9'], [2, 'S6'], [3, 'S11']], hand: ['EX', 'T12', 'S13', 'S4', 'H6'] },
      answer: ['EX', 'S13', 'S4'], no: { T12: '@follow:S', H6: '@follow:S' },
    },
    {
      id: 'win', kind: 'pick', from: 'trick', view: { trick: [[0, 'D10'], [1, 'EX'], [2, 'D13'], [3, 'D4']] },
      answer: ['D13'], no: { EX: 'excuse', D10: 'led', D4: 'low' },
    },
    { id: 'back', kind: 'show', view: { swap: ['EX', 'S2'] } },
    {
      id: 'save', kind: 'pick', from: 'hand', view: { trick: [[3, 'T20']], hand: ['EX', 'T1', 'S8', 'D10'] },
      answer: ['EX'], no: { T1: 'petit', S8: '@trumpLed', D10: '@trumpLed' },
    },
    {
      id: 'lead', kind: 'choice', view: { trick: [[0, 'EX'], [1, 'H5']] },
      options: ['any', 'heart', 'trump'], answer: 'heart', no: { any: 'any', trump: 'trump' },
    },
    {
      id: 'last', kind: 'pick', from: 'hand', view: { trick: [[1, 'C10'], [2, 'C2'], [3, 'C8']], hand: ['EX', 'C6'] },
      answer: ['EX'], no: { C6: 'late' },
    },
  ],
};
