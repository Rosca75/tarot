package ai

import (
	"testing"

	"tarot/internal/tarot"
)

// giant holds a hand that wins everything, junk a hand that wins nothing.
const (
	giant = "T21 T20 T19 T18 T17 T16 T15 T14 T13 T12 EX S14 S13 S12 H14 H13 D14 C14"
	junk  = "S2 S3 S5 S7 H1 H4 H6 H8 D2 D3 D9 D10 C5 C6 C8 C9 T2 T5"
)

// bidder deals a hand to the first player to speak.
func bidder(t *testing.T, hand string) tarot.Observation {
	t.Helper()
	free := tarot.AllCards().Minus(set(hand)).Cards()
	hands := [][]tarot.Card{nil, set(hand).Cards(), nil, nil}
	for _, s := range []int{0, 2, 3} {
		hands[s], free = free[:18], free[18:]
	}
	d, err := tarot.NewDealFrom(4, 0, hands, free)
	check(t, err)
	return d.Observe(1)
}

func TestBidMakesSense(t *testing.T) {
	for level := Noisette; level <= Ristretto; level++ {
		p := NewWithBudget(level, tarot.NewRand(3), smallBudget)
		if b := p.Bid(bidder(t, giant)); b < tarot.Garde {
			t.Errorf("level %d says %v with a giant hand", level, b)
		}
		if b := p.Bid(bidder(t, junk)); b != tarot.Pass {
			t.Errorf("level %d says %v with nothing", level, b)
		}
	}
}

func TestSlam(t *testing.T) {
	cases := []struct {
		hand string
		want bool
	}{
		{giant, true},
		{"T21 T20 T19 T18 T17 T16 T15 T14 T13 T12 T11 S14 S13 S12 H14 H13 D14 C14", true},
		{"T21 T20 T19 T18 T17 T16 T15 T14 T13 T12 T11 S14 S13 S11 H14 H13 D14 C14", false}, // the knight of spades is out
		{"T21 T20 T19 T17 T16 T15 T14 T13 T12 T11 T10 S14 S13 S12 H14 H13 D14 C14", false}, // the 18 is out
		{junk, false},
	}
	for _, c := range cases {
		if got := surelySlam(set(c.hand)); got != c.want {
			t.Errorf("%s: %v", c.hand, got)
		}
	}
	d := situation{players: 4, bid: tarot.Garde, hands: []string{giant, "T1 T2 T3 T4 S1 S2 S3 S4", "T5 T6 T7 T8 S5 S6 S7 S8", "T9 T10 T11 S9 S10 S11"}}
	for _, level := range []Level{Espresso, Ristretto} {
		if _, chelem := NewWithBudget(level, tarot.NewRand(1), smallBudget).Discard(d.beforeDiscard(t)); !chelem {
			t.Errorf("level %d does not announce a certain slam", level)
		}
	}
}

// TestHandful: a taker who is going to win shows the handful.
func TestHandful(t *testing.T) {
	d := situation{players: 4, hands: []string{giant, "T1 T2 T3 T4 S1 S2 S3 S4", "T5 T6 T7 T8 S5 S6 S7 S8", "T9 T10 T11 S9 S10 S11"}}.build(t)
	for d.Turn() != 0 {
		check(t, d.Play(d.Turn(), d.LegalCards()[0], tarot.NoPoignee))
	}
	for level := CafeCreme; level <= Ristretto; level++ {
		if _, p := NewWithBudget(level, tarot.NewRand(1), smallBudget).Play(d.Observe(0)); p == tarot.NoPoignee {
			t.Errorf("level %d keeps a handful secret", level)
		}
	}
}

// TestCall: nobody calls a king they hold when another one is available.
func TestCall(t *testing.T) {
	for seed := range uint64(300) {
		d := tarot.NewDeal(5, 0, tarot.NewRand(seed))
		if d.Cancelled() {
			continue
		}
		check(t, d.Bid(1, tarot.GardeContre))
		o := d.Observe(1)
		if set("S14 H14 D14 C14").Minus(o.Hand).IsEmpty() {
			continue
		}
		for level := Noisette; level <= Espresso; level++ {
			if c := New(level, tarot.NewRand(seed)).Call(o); o.Hand.Has(c) {
				t.Errorf("level %d calls %v from its own hand %v", level, c, o.Hand.Display())
			}
		}
	}
}

// TestEvaluate checks what the coach relies on.
func TestEvaluate(t *testing.T) {
	rng := tarot.NewRand(1)
	for seed := range uint64(6) {
		n := 3 + int(seed)%3
		d := tarot.NewDeal(n, 0, tarot.NewRand(seed+40))
		var players []Player
		for range n {
			players = append(players, New(Espresso, rng))
		}
		for !d.Over() {
			if s := d.Turn(); s >= 0 {
				o := d.Observe(s)
				options := Evaluate(o, smallBudget, rng)
				checkOptions(t, &o, options)
				if i := Recommend(o, options); i < 0 || i >= len(options) {
					t.Fatalf("recommends option %d of %d", i, len(options))
				}
				if Evaluate(d.Observe((s+1)%n), smallBudget, rng) != nil {
					t.Fatal("advice for a player who has nothing to do")
				}
			}
			act(t, d, players)
		}
	}
}

func checkOptions(t *testing.T, o *tarot.Observation, options []Option) {
	t.Helper()
	switch o.Phase {
	case tarot.Bidding:
		if len(options) != len(o.LegalBids) || options[0].Bid != tarot.Pass {
			t.Fatalf("bids: %+v", options)
		}
	case tarot.Calling:
		if len(options) != len(o.Callable) {
			t.Fatalf("calls: %+v", options)
		}
	case tarot.Discarding:
		theirs := goodDiscards(o, tarot.NewRand(8), 1)[0].Cards()
		all := EvaluateDiscard(*o, theirs, smallBudget, tarot.NewRand(9))
		if tarot.SetOf(all[0].Cards...) != tarot.SetOf(theirs...) {
			t.Fatal("the first option is not the discard to judge")
		}
		for _, option := range options {
			if len(option.Cards) != o.DiscardCount {
				t.Fatalf("discard: %+v", option)
			}
		}
	case tarot.Playing:
		if len(options) != o.LegalCards.Len() {
			t.Fatalf("%d options for %d legal cards", len(options), o.LegalCards.Len())
		}
		for i, c := range o.LegalCards.Cards() {
			if options[i].Card != c || options[i].Win < 0 || options[i].Win > 1 {
				t.Fatalf("card %v: %+v", c, options[i])
			}
		}
	}
}

// TestPanicReachesTheCaller: a bug in the simulations must be catchable by whoever
// asked for them, whatever the number of goroutines.
func TestPanicReachesTheCaller(t *testing.T) {
	o := bidder(t, giant)
	for _, workers := range []int{1, 4} {
		caught := func() (p any) {
			defer func() { p = recover() }()
			budget := Budget{Workers: workers}
			explore(newBelief(&o), 2, 0, 64, budget, tarot.NewRand(1), func(*world, *moods, int) (tarot.Sim, bool) { panic("bug") })
			return nil
		}()
		if caught != "bug" {
			t.Errorf("%d workers: caught %v", workers, caught)
		}
	}
}
