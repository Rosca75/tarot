package ai

import (
	"testing"

	"tarot/internal/tarot"
)

// tactic is a position with an obvious good move: want lists the cards that a
// decent player accepts to play.
type tactic struct {
	name string
	situation
	want string
}

// In every position seat 0 took with a Garde sans, and the big cards not named
// are in the dog.
var tactics = []tactic{
	{
		// The Petit cannot win here and the taker holds the trick.
		name: "keeps the Petit under a higher trump",
		situation: situation{players: 4, played: "0:T19", hands: []string{
			"T21 T20 T19 T18 T17 T16 T12 T11 S14 S13 H14", "T1 T3 T5 T7 S2 S3 S4 D14",
			"T2 T4 T6 T8 S5 S6 S7", "T9 T10 T13 S8 S9 S10 S12 C14"}},
		want: "T3 T5 T7",
	},
	{
		name: "captures the Petit with a trump, not with the Excuse",
		situation: situation{players: 4, played: "1:S14 2:T1 3:S4", hands: []string{
			"T21 T20 T18 T17 T9 T8 T6 EX H14 D14", "S14 S3 S5 S8 S9 S10 T10 T11 T12",
			"T1 T2 T4 T5", "S4 S6 S7 S11 S12 S13 T13 T14 T15 C14"}},
		want: "T6 T8 T9 T17 T18 T20 T21",
	},
	{
		// Seat 2 ruffed and nobody can take the trick back: load it.
		name: "gives the queen to a partner who has won the trick",
		situation: situation{players: 4, played: "0:S2 1:S5 2:T2", hands: []string{
			"T21 T20 T18 T17 T9 T8 EX S2 H14 D14", "S5 S1 S4 S6 S7 S8 S9 S10 S11 T10 T11 T12 C14",
			"T7 T2 T4 T5 T3", "S13 S3 T13 T14 T15"}},
		want: "S13",
	},
	{
		// The taker ruffed: whatever we put is lost.
		name: "does not waste a king on a lost trick",
		situation: situation{players: 4, played: "1:S6 2:S7 3:S9 0:S5 3:S8 0:T9 1:S10", hands: []string{
			"T21 T20 T18 T17 T9 T8 S5 EX H14 D14", "S6 S10 S11 T10 T11 T12 C14",
			"S7 S14 S2 S3 S4 T2 T3 T4 T5", "S8 S9 S12 S13 T13 T14 T15"}},
		want: "S2 S3 S4",
	},
}

// play asks a level for its card in a position.
func (s situation) play(t *testing.T, level Level, seed uint64) tarot.Card {
	d := s.build(t)
	if d.Phase() == tarot.TrickDone {
		_, err := d.CollectTrick()
		check(t, err)
	}
	budget := Budget{Worlds: 160, Setup: 80}
	c, _ := NewWithBudget(level, tarot.NewRand(seed), budget).Play(d.Observe(d.Turn()))
	return c
}

func TestTactics(t *testing.T) {
	for _, c := range tactics {
		t.Run(c.name, func(t *testing.T) {
			for level := CafeCreme; level <= Ristretto; level++ {
				right := 0
				for seed := range uint64(10) {
					c.seed = seed
					if set(c.want).Has(c.play(t, level, seed)) {
						right++
					}
				}
				if wanted := 6 + int(level); right < min(wanted, 9) {
					t.Errorf("level %d finds it %d times out of 10", level, right)
				}
			}
		})
	}
}

// TestHuntThePetit: strong in trumps, with a long suit, while somebody else has
// the Petit. An experienced taker leads trumps. (Level 4
// sometimes throws a losing card first: its simulations find both equally good.)
func TestHuntThePetit(t *testing.T) {
	s := situation{players: 4, played: "1:H5 2:H2 3:H4 0:H14", hands: []string{
		"T21 T20 T19 T18 T12 T9 T8 S14 S13 S12 S9 S8 S7 H14", "T2 T3 T4 T5 T7 S2 S3 H5",
		"T1 T6 T10 T13 S1 S5 S6 H2", "T11 T14 T15 S10 S11 S4 H4"}}
	for seed := range uint64(10) {
		s.seed = seed
		if c := s.play(t, Espresso, seed); !c.IsTrump() {
			t.Errorf("seed %d: leads %v", seed, c)
		}
	}
}

// TestExcuseBeforeTheEnd: with two tricks left, the Excuse must go now.
func TestExcuseBeforeTheEnd(t *testing.T) {
	for level := CafeCreme; level <= Ristretto; level++ {
		seen := 0
		for seed := range uint64(1500) {
			if level == Ristretto && seed >= 12 {
				break
			}
			d := whole(t, 4, seed, same(level))
			r := d.Result()
			if r == nil || r.AttackTricks == 0 || r.AttackTricks == 18 {
				continue
			}
			last := d.Tricks()[17]
			for _, p := range last.Plays {
				if p.Card == tarot.Excuse {
					t.Logf("level %d, deal %d: Excuse lost by seat %d", level, seed, p.Seat)
					seen++
				}
			}
		}
		if seen > 0 {
			t.Errorf("level %d lost the Excuse in the last trick %d times", level, seen)
		}
	}
}

// TestDiscard checks the good habits of the discard.
func TestDiscard(t *testing.T) {
	d := situation{players: 4, bid: tarot.Garde, hands: []string{
		"T21 T20 T17 T15 T12 T10 T9 T5 EX S14 S13 S9 S4 H12 H3 D2 D7 C14",
		"T1 T2 T3 T4 S1 S2 S3", "T6 T7 T8 T11 S5 S6 S7 S8", "T13 T14 T16 T18 T19 S10 S11 S12 H14 D14"}}
	for level := CafeCreme; level <= Ristretto; level++ {
		for seed := range uint64(6) {
			d.seed = seed
			o := d.beforeDiscard(t)
			cards, chelem := NewWithBudget(level, tarot.NewRand(seed), Budget{Setup: 240}).Discard(o)
			pile := tarot.SetOf(cards...)
			if chelem {
				t.Errorf("level %d announces a slam with %v", level, o.Hand.Minus(pile).Display())
			}
			short := 0
			for s := tarot.Spades; s <= tarot.Clubs; s++ {
				if o.Hand.Minus(pile).OfSuit(s).Len() <= 1 {
					short++
				}
			}
			if short == 0 {
				t.Errorf("level %d can ruff nowhere soon: %v from %v", level, pile.Display(), o.Hand.Display())
			}
		}
	}
}
