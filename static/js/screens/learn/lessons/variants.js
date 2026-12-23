// Lesson 11: three players, five players and the called King.
export default {
  id: 'variants',
  trump: 20,
  steps: [
    { id: 'three', kind: 'show', view: { seats: [['you', 'taker'], ['colette', 'defender'], ['gaston', 'defender']] } },
    {
      id: 'tricks3', kind: 'choice', view: { piles: [['you', '?'], ['colette', '?'], ['gaston', '?'], ['dog', 6]] }, options: ['18', '24', '26'], answer: '24',
      no: { 18: 'four', 26: 'dog' },
    },
    {
      id: 'five', kind: 'show',
      view: {
        seats: [['colette', 'taker'], ['odette', 'partner'], ['marcel', 'defender'], ['gaston', 'defender'], ['you', 'defender']],
        called: 'D14',
      },
    },
    {
      id: 'call', kind: 'pick', from: 'cards', any: true,
      view: {
        cards: ['S14', 'H14', 'C14', 'D14'],
        hand: ['EX', 'T19', 'T15', 'T12', 'T8', 'T3', 'S14', 'S9', 'H14', 'H11', 'H5', 'C13', 'C6', 'D10', 'D4'],
      },
      answer: ['C14', 'D14'], no: { S14: 'mine', H14: 'mine' },
    },
    {
      id: 'secret', kind: 'choice',
      view: { hand: ['T18', 'T11', 'T9', 'T4', 'S13', 'S8', 'H10', 'H7', 'H6', 'C12', 'C9', 'C3', 'D14', 'D9', 'D6'], lit: ['D14'] },
      options: ['yes', 'no'], answer: 'no', no: { yes: 'yes' },
    },
    {
      id: 'lead', kind: 'many', from: 'hand', called: 'C14',
      view: { trick: [], leader: 0, hand: ['T10', 'S12', 'S3', 'H9', 'C13', 'C5', 'D7'] },
      answer: ['T10', 'S12', 'S3', 'H9', 'D7'], no: { C13: 'called', C5: 'called' },
    },
    {
      id: 'alone', kind: 'choice', view: { dog: ['T5', 'D14', 'S7'] }, options: ['nobody', 'again'], answer: 'nobody',
      no: { again: 'again' },
    },
  ],
};
