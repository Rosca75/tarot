// Lesson 1: the 78 cards.
const run = (suit, from, to) => Array.from({ length: to - from + 1 }, (_, i) => `${suit}${from + i}`);

export default {
  id: 'deck',
  trump: 1,
  steps: [
    { id: 'hello', kind: 'show', pose: 'wave', view: { fan: ['S5', 'H12', 'T7', 'EX', 'T21', 'D14', 'C9'] } },
    { id: 'suits', kind: 'show', view: { rows: ['S', 'H', 'D', 'C'].map((suit) => run(suit, 1, 14)) } },
    {
      id: 'ace', kind: 'pick', from: 'cards', view: { cards: ['S14', 'S1', 'S7', 'S2'] }, answer: ['S1'],
      no: { S2: 'two', S7: 'seven', S14: 'king' },
    },
    { id: 'courts', kind: 'show', view: { cards: ['H11', 'H12', 'H13', 'H14'], caps: 'rank' } },
    {
      id: 'order', kind: 'sort', cards: ['H13', 'H10', 'H12', 'H14', 'H11'],
      answer: ['H10', 'H11', 'H12', 'H13', 'H14'],
      no: { H11: 'jack', H12: 'knight', H13: 'queen', H14: 'king' },
    },
    { id: 'trumps', kind: 'show', view: { rows: [run('T', 1, 11), run('T', 12, 21)] } },
    { id: 'excuse', kind: 'show', view: { cards: ['EX'] } },
    {
      id: 'find', kind: 'many', from: 'cards',
      view: { cards: ['H5', 'T3', 'S14', 'T17', 'D12', 'EX', 'T21', 'C1'] }, answer: ['T3', 'T17', 'T21'],
      no: { H5: 'suit', S14: 'king', D12: 'suit', EX: 'excuse', C1: 'suit' },
    },
    {
      id: 'count', kind: 'choice', view: { cards: ['D11', 'D12', 'D13', 'D14'] },
      options: ['13', '14', '21'], answer: '14', no: { 13: '13', 21: '21' },
    },
  ],
};
