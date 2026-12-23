package ai

import (
	"encoding/json"
	"testing"

	"tarot/internal/tarot"
)

// TestNeverIllegal plays thousands of deals: the engine refuses illegal actions.
func TestNeverIllegal(t *testing.T) {
	deals := map[Level]int{Noisette: 2000, CafeCreme: 1500, Espresso: 1500, Ristretto: 12}
	for level, count := range deals {
		for n := 3; n <= 5; n++ {
			t.Run(string(rune('0'+level))+"/"+string(rune('0'+n)), func(t *testing.T) {
				t.Parallel()
				if testing.Short() {
					count /= 10
				}
				taken := 0
				for seed := range uint64(count) {
					if d := whole(t, n, seed, same(level)); d.Result() != nil {
						taken++
					}
				}
				if taken < count/2 {
					t.Errorf("only %d contracts in %d deals", taken, count)
				}
			})
		}
	}
}

// TestMixedTable checks that levels get along at the same table.
func TestMixedTable(t *testing.T) {
	for seed := range uint64(30) {
		for n := 3; n <= 5; n++ {
			whole(t, n, 1000+seed, func(s int) Level { return Level((s+int(seed))%4 + 1) })
		}
	}
}

// TestDeterministic checks that a seed always gives the same deal, whatever the
// number of goroutines.
func TestDeterministic(t *testing.T) {
	for level := Noisette; level <= Ristretto; level++ {
		var first string
		for try := range 2 {
			d := tarot.NewDeal(4, 1, tarot.NewRand(77))
			budget := smallBudget
			budget.Workers = 1 + 3*try
			var players []Player
			for s := range 4 {
				players = append(players, NewWithBudget(level, tarot.NewRand(uint64(s)), budget))
			}
			for !d.Over() {
				act(t, d, players)
			}
			data, err := json.Marshal(d)
			check(t, err)
			if try == 0 {
				first = string(data)
			} else if first != string(data) {
				t.Errorf("level %d: two different games from the same seed", level)
			}
		}
	}
}

// TestWorldsRespectFacts checks that the imagined hands never contradict what is
// certain, and that the real deal is among the possible ones.
func TestWorldsRespectFacts(t *testing.T) {
	rng := tarot.NewRand(5)
	for seed := range uint64(60) {
		n := 3 + int(seed)%3
		d := tarot.NewDeal(n, 0, tarot.NewRand(seed))
		var players []Player
		for s := range n {
			players = append(players, New(CafeCreme, tarot.NewRand(seed+uint64(s))))
		}
		for !d.Over() {
			if d.Turn() >= 0 {
				o := d.Observe(d.Turn())
				b := newBelief(&o)
				c := b.newChain(rng)
				for range 3 {
					checkWorld(t, &o, c.world)
					c.walk(5)
				}
			}
			act(t, d, players)
		}
	}
}

func checkWorld(t *testing.T, o *tarot.Observation, w world) {
	t.Helper()
	c := o.Constraints()
	all := w[hiddenPile]
	if all.Len() != c.HiddenCount || !c.HiddenCan.Contains(all) {
		t.Fatalf("hidden pile %v: want %d cards among %v", all.Cards(), c.HiddenCount, c.HiddenCan.Cards())
	}
	for s := range o.Players {
		f := c.Seats[s]
		if w[s].Len() != f.Count || !w[s].Contains(f.Must) || !f.Can.Contains(w[s]) {
			t.Fatalf("seat %d has %v: want %d cards", s, w[s].Cards(), f.Count)
		}
		if !all.Intersect(w[s]).IsEmpty() {
			t.Fatal("a card in two hands")
		}
		all = all.Union(w[s])
	}
	if all != c.Unseen.Union(o.Hand) {
		t.Fatal("cards missing")
	}
}
