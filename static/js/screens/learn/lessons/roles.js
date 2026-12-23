// Lesson 8: taker, defenders, dog and discard.
export default {
  id: 'roles',
  trump: 14,
  steps: [
    {
      id: 'sides', kind: 'show',
      view: { seats: [['colette', 'taker'], ['marcel', 'defender'], ['gaston', 'defender'], ['you', 'defender']] },
    },
    {
      id: 'ally', kind: 'choice',
      view: { trick: [[1, 'D9'], [2, 'D14'], [3, 'D11'], [0, 'D13']], winner: 2, taker: 1 },
      options: ['yes', 'no'], answer: 'yes', no: { no: 'no' },
    },
    { id: 'dog', kind: 'show', view: { dog: ['T14', 'S9', 'H12', 'C5', 'D11', 'T3'] } },
    {
      id: 'allowed', kind: 'many', from: 'cards',
      view: { cards: ['EX', 'T21', 'T9', 'S14', 'S10', 'H13', 'C11', 'C8', 'D5', 'D2'] },
      answer: ['S10', 'H13', 'C11', 'C8', 'D5', 'D2'],
      no: { EX: '@oudler', T21: '@oudler', T9: '@keepTrump', S14: '@king' },
    },
    {
      id: 'discard', kind: 'discard', size: 6, best: ['C13', 'C7', 'C4', 'D11', 'D8', 'D5'],
      hand: ['EX', 'T21', 'T18', 'T16', 'T14', 'T11', 'T9', 'T8', 'T5', 'T1', 'S14', 'S13', 'S9', 'S3',
        'H14', 'H12', 'H10', 'H6', 'C13', 'C7', 'C4', 'D11', 'D8', 'D5'],
    },
    {
      id: 'whose', kind: 'choice', view: { piles: [['discard', 6]] }, options: ['taker', 'defence', 'nobody'], answer: 'taker',
      no: { defence: 'defence', nobody: 'nobody' },
    },
  ],
};
