// Lesson 12: a last warm-up, then the real table with the coach.
export const ANOTHER_GAME = Object.freeze({ players: 4, level: 1, deals: 3, coach: true });
// The very first guided game is always dealt the same way, so that it teaches every role: the
// player defends an easy contract, then holds a clear Garde, then a hesitant hand. It also sits
// Colette, Marcel and Gaston as below. Checked by internal/game/guided_test.go.
export const FIRST_GAME = Object.freeze({ ...ANOTHER_GAME, seed: 22187869 });

export default {
  id: 'first',
  trump: 21,
  steps: [
    { id: 'memo', kind: 'show', view: { list: ['follow', 'cut', 'over', 'excuse'] } },
    {
      id: 'game', kind: 'hand', taker: 0, points: 26,
      hands: {
        0: ['EX', 'T21', 'T16', 'H12'], 1: ['T19', 'S7', 'H5', 'D13'],
        2: ['T1', 'H8', 'C13', 'D9'], 3: ['S10', 'H14', 'H3', 'C2'],
      },
      tricks: [
        { leader: 3, plays: ['H14', 'EX', 'H5', 'H8'], no: { H12: 'knight', T21: '@follow:H', T16: '@follow:H' } },
        { leader: 3, plays: ['S10', 'T16', 'S7', 'T1'], no: { T21: 'big', H12: '@trump:S' } },
        { leader: 0, plays: ['T21', 'T19', 'D9', 'C2'], no: { H12: 'knight' } },
        { leader: 0, plays: ['H12', 'D13', 'C13', 'H3'], winner: 0, no: {} },
      ],
    },
    { id: 'launch', kind: 'launch', view: { seats: [['colette', ''], ['marcel', ''], ['gaston', ''], ['you', '']] }, config: FIRST_GAME },
  ],
};
