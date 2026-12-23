package tarot

import (
	"encoding/json"
	"math/rand/v2"
	"testing"
)

// TestSimAgreesWithDeal starts a simulation from the true hidden cards at every
// step of random deals, plays the same cards on both sides and compares.
func TestSimAgreesWithDeal(t *testing.T) {
	for players := 3; players <= 5; players++ {
		rng := NewRand(uint64(50 + players))
		for i := range 400 {
			d := NewDeal(players, i%players, rng)
			start := rng.IntN(100)
			for n := 0; !d.Over() && (n < start || d.Phase() != Playing && d.Phase() != TrickDone); n++ {
				step(t, d, rng, lateExcuse)
			}
			if d.Over() {
				continue
			}
			o := d.Observe(rng.IntN(players))
			sim := NewSim(&o, d.hands, d.partner)
			follow(t, d, sim, rng)
		}
	}
}

// follow plays the deal to the end, repeating each card in the simulation.
func follow(t *testing.T, d *Deal, sim Sim, rng *rand.Rand) {
	t.Helper()
	bonus := len(d.poignees)
	for !d.Over() {
		if d.Phase() == TrickDone {
			step(t, d, rng, lateExcuse)
			continue
		}
		if sim.Turn() != d.Turn() || sim.Legal() != SetOf(d.LegalCards()...) || len(sim.Trick()) != len(d.trick.Plays) ||
			sim.Hands != d.hands || sim.TricksDone() != len(d.tricks) || sim.Done() {
			t.Fatal("the simulation has diverged")
		}
		seat, c := d.Turn(), lateExcuse(d, d.LegalCards(), rng)
		wantCode(t, d.Play(seat, c, NoPoignee), "")
		if w := sim.Play(c); w >= 0 {
			res, err := d.CollectTrick()
			wantCode(t, err, "")
			if res.Winner != w {
				t.Fatalf("winner %d, simulation %d", res.Winner, w)
			}
		}
	}
	r := d.Result()
	points, oudlers := sim.AttackPoints()
	if !sim.Done() || points != r.Points || oudlers != SetOf(r.Oudlers...) || sim.AttackTricks() != r.AttackTricks ||
		sim.PerDefender() != r.PerDefender || len(d.poignees) != bonus {
		t.Fatalf("simulation %d points, %d per defender; deal %+v", points, sim.PerDefender(), r)
	}
	for s, want := range r.Scores {
		if sim.Score(s) != want || sim.IsAttack(s) != (s == r.Taker || s == r.Partner) {
			t.Fatalf("seat %d: %d, want %d", s, sim.Score(s), want)
		}
	}
}

// simFromStart is a 4-player garde ready for simulations.
func simFromStart(players int) Sim {
	rng := NewRand(9)
	d := NewDeal(players, 0, rng)
	for d.Cancelled() {
		d = NewDeal(players, 0, rng)
	}
	partner, called := -1, NoCard
	if players == 5 {
		partner, called = 2, NewCard(Spades, King)
	}
	return NewSimFrom(SimSetup{Players: players, Leader: 1, Taker: 1, Partner: partner, Called: called,
		Bid: Garde, Hands: d.dealt, Pile: d.dog})
}

// rollout plays random cards to the end.
func rollout(sim Sim, rng *rand.Rand) int {
	for !sim.Done() {
		legal := sim.Legal()
		sim.Play(legal.Nth(rng.IntN(legal.Len())))
	}
	return sim.Score(0)
}

func TestSimForksAndDoesNotAllocate(t *testing.T) {
	sim, rng := simFromStart(4), NewRand(1)
	if a, b := rollout(sim, NewRand(4)), rollout(sim, NewRand(4)); a != b || sim.TricksDone() != 0 {
		t.Error("a copy of a simulation must be independent")
	}
	if n := testing.AllocsPerRun(50, func() { rollout(sim, rng) }); n != 0 {
		t.Errorf("%v allocations per game", n)
	}
}

func BenchmarkSimRollout(b *testing.B) {
	for _, players := range []int{3, 4, 5} {
		b.Run(string(rune('0'+players))+"players", func(b *testing.B) {
			sim, rng := simFromStart(players), NewRand(1)
			b.ReportAllocs()
			for b.Loop() {
				rollout(sim, rng)
			}
		})
	}
}

// midGame is a 4-player deal after 8 tricks.
func midGame(b *testing.B) *Deal {
	d, rng := NewDeal(4, 0, NewRand(12)), NewRand(3)
	taking := d.Turn()
	if err := d.Bid(taking, Garde); err != nil {
		b.Fatal(err)
	}
	for d.Phase() == Bidding {
		_ = d.Bid(d.Turn(), Pass)
	}
	for len(d.tricks) < 8 || d.Phase() != Playing {
		step(b, d, rng, randomCard)
	}
	return d
}

func BenchmarkObserve(b *testing.B) {
	d := midGame(b)
	b.ReportAllocs()
	for b.Loop() {
		d.Observe(d.turn)
	}
}

func BenchmarkConstraints(b *testing.B) {
	d := midGame(b)
	o := d.Observe(d.turn)
	b.ReportAllocs()
	for b.Loop() {
		o.Constraints()
	}
}

func BenchmarkNewSim(b *testing.B) {
	d := midGame(b)
	o := d.Observe(d.turn)
	b.ReportAllocs()
	for b.Loop() {
		NewSim(&o, d.hands, -1)
	}
}

func BenchmarkLegalPlays(b *testing.B) {
	hand, trick := set("S1 S9 H2 T3 T9 T12 EX"), plays("0:D5 1:T8")
	for b.Loop() {
		LegalPlays(hand, trick, NoCard)
	}
}

// BenchmarkNewDealFromAndPlay is a whole deal through the checked methods.
func BenchmarkNewDealFromAndPlay(b *testing.B) {
	base := NewDeal(4, 0, NewRand(12))
	var hands [][]Card
	for s := range 4 {
		hands = append(hands, base.dealt[s].Cards())
	}
	dog, rng := base.dog.Cards(), NewRand(1)
	b.ReportAllocs()
	for b.Loop() {
		d, err := NewDealFrom(4, 0, hands, dog)
		if err != nil {
			b.Fatal(err)
		}
		finish(b, d, rng, randomCard)
	}
}

func BenchmarkSave(b *testing.B) {
	d := midGame(b)
	for b.Loop() {
		_, _ = json.Marshal(d)
	}
}
