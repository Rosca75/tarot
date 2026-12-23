// Lesson 6: the three oudlers and the points the taker needs.
const NEED = ['56', '51', '41', '36'];

export default {
  id: 'oudlers',
  trump: 10,
  steps: [
    { id: 'three', kind: 'show', view: { cards: ['T1', 'T21', 'EX'] } },
    {
      id: 'find', kind: 'many', from: 'cards', view: { cards: ['H1', 'T21', 'T2', 'S14', 'EX', 'T20', 'T1'] },
      answer: ['T21', 'EX', 'T1'], no: { H1: 'one', T2: 'two', S14: 'king', T20: 'twenty' },
    },
    { id: 'target', kind: 'target', goal: 2 },
    {
      id: 'quiz1', kind: 'choice', view: { cards: ['T1', 'T21'] }, options: NEED, answer: '41',
      no: { 56: 'zero', 51: 'one', 36: 'three' },
    },
    {
      id: 'quiz2', kind: 'choice', view: { cards: ['S14', 'H14', 'C14'] }, options: NEED, answer: '56',
      no: { 51: 'kings', 41: 'kings', 36: 'kings' },
    },
    { id: 'quiz3', kind: 'choice', view: { gauge: 50, flags: true }, options: ['yes', 'no'], answer: 'no', no: { yes: 'yes' } },
    {
      id: 'catch', kind: 'pick', from: 'hand',
      view: { trick: [[1, 'S8'], [2, 'S11'], [3, 'T1']], hand: ['T18', 'T6', 'H13', 'C2'] },
      answer: ['T6'], no: { T18: 'waste', H13: '@trump:S', C2: '@trump:S' },
    },
  ],
};
