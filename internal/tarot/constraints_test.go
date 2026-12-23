package tarot

import "testing"

// TestConstraintsAreTrue checks on random deals that what Constraints declares
// certain is true, and that the numbers of cards add up.
func TestConstraintsAreTrue(t *testing.T) {
	facts := 0
	for players := 3; players <= 5; players++ {
		rng := NewRand(uint64(40 + players))
		for i := range 1200 {
			d := NewDeal(players, i%players, rng)
			record(t, d, rng)
			for seat := range players {
				o := d.Observe(seat)
				facts += checkConstraints(t, d, &o)
			}
		}
	}
	if facts == 0 {
		t.Error("nothing was ever deduced")
	}
}

func checkConstraints(t *testing.T, d *Deal, o *Observation) (facts int) {
	t.Helper()
	c := o.Constraints()
	count, hidden := 0, c.Unseen
	for s := range o.Players {
		f, real := c.Seats[s], d.hands[s]
		if !f.Can.Contains(real) || !real.Contains(f.Must) || !f.Can.Contains(f.Must) || f.Count != real.Len() {
			t.Fatalf("seat %d about %d: must %v, can %v, truth %v", o.Seat, s, f.Must.Cards(), f.Can.Cards(), real.Cards())
		}
		for suit := Spades; suit <= Trumps; suit++ {
			if f.Void[suit] && !real.OfSuit(suit).IsEmpty() {
				t.Fatalf("seat %d is not void in %v", s, suit)
			}
		}
		if !real.Intersect(TrumpsAbove(f.MaxTrump)).IsEmpty() {
			t.Fatalf("seat %d has a trump above %d", s, f.MaxTrump)
		}
		if s == o.Seat {
			if f.Must != real || f.Can != real {
				t.Fatal("a player knows their own hand")
			}
			continue
		}
		count += f.Count
		hidden = hidden.Minus(real)
		facts += f.Must.Len() + c.Unseen.Minus(f.Can).Len()
	}
	if count+c.HiddenCount != c.Unseen.Len() || hidden.Len() != c.HiddenCount {
		t.Fatalf("%d in hands + %d hidden for %d unseen", count, c.HiddenCount, c.Unseen.Len())
	}
	if c.HiddenCount > 0 && !c.HiddenCan.Contains(hidden) {
		t.Fatalf("hidden pile %v is not within %v", hidden.Cards(), c.HiddenCan.Cards())
	}
	return facts
}

func TestDeductions(t *testing.T) {
	tests := []struct {
		name  string
		trick string
		seat  int
		void  string // suit letters
		max   int
	}{
		{"follows", "0:S1 1:S2", 1, "", 21},
		{"ruffs", "0:S1 1:T5", 1, "S", 21},
		{"cannot ruff", "0:S1 1:H5", 1, "ST", 0},
		{"undertrumps while ruffing", "0:S1 1:T9 2:T5", 2, "S", 9},
		{"overtrumps while ruffing", "0:S1 1:T9 2:T12", 2, "S", 21},
		{"undertrumps on a trump", "0:T15 1:T5", 1, "", 15},
		{"no trump on a trump", "0:T15 1:H5", 1, "T", 0},
		{"Excuse proves nothing", "0:S1 1:EX", 1, "", 21},
		{"after an Excuse, sets the suit", "0:EX 1:H5 2:S3", 1, "", 21},
		{"after an Excuse, cannot follow", "0:EX 1:H5 2:S3", 2, "HT", 0},
		{"leader", "0:T3 1:T5", 0, "", 21},
	}
	for _, tt := range tests {
		c := Constraints{Unseen: AllCards()}
		for s := range c.Seats {
			c.Seats[s] = SeatFacts{Can: AllCards(), MaxTrump: 21}
		}
		c.learnFromTrick(plays(tt.trick))
		c.applyVoids(4)
		f, void := c.Seats[tt.seat], ""
		for suit := Spades; suit <= Trumps; suit++ {
			if f.Void[suit] {
				void += suit.String()
			}
		}
		if void != tt.void || f.MaxTrump != tt.max {
			t.Errorf("%s: void in %q up to %d, want %q %d", tt.name, void, f.MaxTrump, tt.void, tt.max)
		}
	}
}

func TestDeductionsFromTheTaker(t *testing.T) {
	// The taker calls a queen: everybody learns that they hold the four kings.
	d := dealWith(t, 5, 4, "S1 T9 H12", "S14 H14 D14 C14 T5 T6 T21", "T1 T2", "S13 T3 T4", "T7 T8")
	taking(t, d, Garde)
	wantCode(t, d.Call(0, cards("S13")[0]), "")
	o := d.Observe(1)
	c := o.Constraints()
	if c.Seats[0].Must != set("S14 H14 D14 C14 S1 T9 H12") || c.HiddenCount != 0 {
		t.Errorf("before the discard, the taker has %v", c.Seats[0].Must.Cards())
	}
	wantCode(t, d.Discard(0, cards("S1 H12 S2"), false), "")
	o = d.Observe(1)
	c = o.Constraints()
	// T9 was in the dog and was not shown in the discard: it is in hand.
	if c.Seats[0].Must != set("S14 H14 D14 C14 T9") || c.HiddenCount != 3 {
		t.Errorf("after the discard, the taker has %v", c.Seats[0].Must.Cards())
	}
	if c.Seats[2].Can.Has(cards("H12")[0]) || !c.HiddenCan.Has(cards("H12")[0]) || c.HiddenCan.Has(cards("T10")[0]) {
		t.Error("a card of the dog is with the taker or in the discard")
	}
}

func TestDeductionsFromACalledKnight(t *testing.T) {
	const courts = "S14 H14 D14 C14 S13 H13 D13 C13"
	for _, bid := range []Bid{Garde, GardeSans} {
		d := dealWith(t, 5, 4, "S1 S2 S3", courts+" T5 T6 T21", "T1 T2", "S12 T3 T4", "T7 T8")
		taking(t, d, bid)
		wantCode(t, d.Call(0, cards("S12")[0]), "")
		must := set(courts) // nothing can be discarded in a Garde sans
		if bid == Garde {
			wantCode(t, d.Discard(0, cards("S1 S2 S13"), false), "")
			must = set("S14 H14 D14 C14") // the queens may be in the discard
		}
		o := d.Observe(1)
		c := o.Constraints()
		if c.Seats[0].Must != must || c.Seats[3].Can.Has(cards("H13")[0]) || !c.Seats[0].Can.Contains(must) {
			t.Errorf("%v: the taker has %v", bid, c.Seats[0].Must.Cards())
		}
	}
}

func TestDeductionsFromPoignee(t *testing.T) {
	// Seven trumps and the Excuse: showing it proves there is no other trump.
	d := dealWith(t, 5, 0, "", "T1 T21", "T2 T3 T4 T5 T6 T7 T8 EX")
	taking(t, d, GardeContre)
	wantCode(t, d.Call(1, d.CallableCards()[0]), "")
	wantCode(t, d.Announce(1, false), "")
	wantCode(t, d.Play(1, cards("T2")[0], SimplePoignee), "")
	o := d.Observe(3)
	c := o.Constraints()
	if c.Seats[1].Must != set("T3 T4 T5 T6 T7 T8 EX") || c.Seats[1].Can.OfSuit(Trumps) != set("T3 T4 T5 T6 T7 T8") {
		t.Errorf("must %v can %v", c.Seats[1].Must.Cards(), c.Seats[1].Can.Cards())
	}
	if c.Seats[2].Can.Has(Excuse) || c.HiddenCan.Has(Excuse) {
		t.Error("the Excuse is known to be with seat 1")
	}
}
