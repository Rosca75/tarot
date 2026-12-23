package tarot

import (
	"slices"
	"testing"
)

// calm is a 4-player deal without anything special: seat 0 deals, 1 starts.
func calm(t *testing.T) *Deal {
	return dealWith(t, 4, 0, "S1 S2 S3 H1 H2 H3", "T1 T2", "T3 T4", "T5 T6", "T7 T8")
}

func TestNewDeal(t *testing.T) {
	for n := 3; n <= 5; n++ {
		a, b := NewDeal(n, 1, NewRand(7)), NewDeal(n, 1, NewRand(7))
		c := NewDeal(n, 1, NewRand(8))
		if a.dealt != b.dealt || a.dog != b.dog {
			t.Error("the same seed must give the same deal")
		}
		if a.dealt == c.dealt {
			t.Error("another seed must give another deal")
		}
		if a.Phase() != Bidding || a.Turn() != 2%n || a.Dealer() != 1 || a.Taker() != -1 || a.Partner() != -1 {
			t.Errorf("wrong start with %d players", n)
		}
		if a.DealtHand(0) != a.Hand(0) || a.DogShown() || a.SidesKnown() || a.CalledCard() != NoCard {
			t.Errorf("wrong state at the start with %d players", n)
		}
	}
	for _, n := range []int{2, 6} {
		func() {
			defer func() {
				if recover() == nil {
					t.Errorf("%d players accepted", n)
				}
			}()
			NewDeal(n, 0, NewRand(1))
		}()
	}
}

func TestNewDealFromRefusesBadCards(t *testing.T) {
	good := NewDeal(4, 0, NewRand(3))
	fresh := func() ([][]Card, []Card) {
		var h [][]Card
		for s := range 4 {
			h = append(h, good.Hand(s).Cards())
		}
		return h, good.Dog().Cards()
	}
	h, dog := fresh()
	if _, err := NewDealFrom(4, 3, h, dog); err != nil {
		t.Fatal(err)
	}
	check := func(name string, players, dealer int, h [][]Card, dog []Card) {
		if _, err := NewDealFrom(players, dealer, h, dog); err == nil {
			t.Errorf("%s: accepted", name)
		}
	}
	check("2 players", 2, 0, h, dog)
	check("dealer out of range", 4, 4, h, dog)
	check("missing hand", 4, 0, h[:3], dog)
	check("short dog", 4, 0, h, dog[:5])
	h[1] = h[1][:17]
	check("short hand", 4, 0, h, dog)
	h, dog = fresh()
	h[2][0] = h[1][0]
	check("duplicate card", 4, 0, h, dog)
	h, dog = fresh()
	h[2][0] = NoCard
	check("impossible card", 4, 0, h, dog)
}

func TestPetitSec(t *testing.T) {
	petit := "T1 S1 S2 S3 S4 S5 S6 S7 S8 S9 S10 S11 H1 H2 H3 H4 H5 H6"
	d := dealWith(t, 4, 0, "C1 C2 C3 C4 C5 C6", "T2", "T3", petit, "EX")
	if !d.Cancelled() || d.PetitSecSeat() != 2 || !d.Over() || d.Turn() != -1 || d.LegalBids() != nil {
		t.Fatal("a lone Petit must cancel the deal")
	}
	wantCode(t, d.Bid(1, Garde), ErrWrongPhase)
	withExcuse := "T1 EX" + petit[len("T1 S1"):]
	if dealWith(t, 4, 0, "C1 C2 C3 C4 C5 C6", "T2", "T3", withExcuse).Cancelled() {
		t.Error("the Excuse protects from the petit sec")
	}
	withTrump := "T1 T9" + petit[len("T1 S1"):]
	if dealWith(t, 4, 0, "C1 C2 C3 C4 C5 C6", "T2", "T3", withTrump).Cancelled() {
		t.Error("a second trump protects from the petit sec")
	}
}

func TestBiddingRound(t *testing.T) {
	d := calm(t)
	wantCode(t, d.Bid(0, Garde), ErrNotYourTurn)
	wantCode(t, d.Bid(1, Bid(7)), ErrBidTooLow)
	wantCode(t, d.Bid(1, Petite), "")
	if got := d.LegalBids(); !slices.Equal(got, []Bid{Pass, Garde, GardeSans, GardeContre}) {
		t.Errorf("legal bids after a Petite: %v", got)
	}
	wantCode(t, d.Bid(2, Petite), ErrBidTooLow)
	wantCode(t, d.Bid(2, Garde), "")
	wantCode(t, d.Bid(3, Pass), "")
	wantCode(t, d.Bid(0, Petite), ErrBidTooLow)
	wantCode(t, d.Bid(0, Pass), "")
	if d.Taker() != 2 || d.Contract() != Garde || d.Phase() != Discarding || d.Turn() != 2 {
		t.Fatalf("taker %d contract %v phase %s", d.Taker(), d.Contract(), d.Phase())
	}
	if d.Hand(2).Len() != 24 || !d.DogShown() || !d.SidesKnown() || len(d.Bids()) != 4 {
		t.Error("the dog must be shown and join the taker's hand")
	}
	wantCode(t, d.Bid(2, GardeSans), ErrWrongPhase)
}

func TestEverybodyPasses(t *testing.T) {
	d := calm(t)
	for _, s := range []int{1, 2, 3, 0} {
		if d.AllPassed() || d.Over() {
			t.Fatal("over too early")
		}
		wantCode(t, d.Bid(s, Pass), "")
	}
	if !d.AllPassed() || !d.Over() || d.Turn() != -1 || d.Taker() != -1 || d.Result() != nil || d.LegalBids() != nil {
		t.Error("wrong state after four passes")
	}
	wantCode(t, d.Bid(1, Garde), ErrWrongPhase)
}

func TestGardeContreStopsTheBidding(t *testing.T) {
	d := calm(t)
	wantCode(t, d.Bid(1, GardeContre), "")
	if d.Taker() != 1 || d.Phase() != Announcing || d.Turn() != 1 || d.DogShown() || d.Hand(1).Len() != 18 {
		t.Error("the bidding must stop and the dog stay hidden")
	}
	wantCode(t, d.Discard(1, nil, false), ErrWrongPhase)
	wantCode(t, d.Announce(2, true), ErrNotYourTurn)
	wantCode(t, d.Announce(1, true), "")
	if d.Phase() != Playing || d.Turn() != 1 || !d.ChelemAnnounced() {
		t.Error("the announcer of a slam leads")
	}
}

func TestSlamAnnouncerLeads(t *testing.T) {
	for _, chelem := range []bool{false, true} {
		d := calm(t)
		for _, b := range []Bid{Pass, Pass, GardeSans, Pass} {
			wantCode(t, d.Bid(d.Turn(), b), "")
		}
		wantCode(t, d.Announce(3, chelem), "")
		want := 1 // after the dealer
		if chelem {
			want = 3
		}
		if d.Turn() != want || d.CurrentTrick().Leader != want {
			t.Errorf("chelem %v: seat %d leads, want %d", chelem, d.Turn(), want)
		}
	}
}

// taking runs the bidding so that the seat after the dealer wins it.
func taking(t *testing.T, d *Deal, b Bid) {
	t.Helper()
	wantCode(t, d.Bid(d.Turn(), b), "")
	for d.Phase() == Bidding {
		wantCode(t, d.Bid(d.Turn(), Pass), "")
	}
}

func TestCallableCards(t *testing.T) {
	kings, queens, knights := "S14 H14 D14 C14", " S13 H13 D13 C13", " S12 H12 D12 C12"
	tests := []struct{ hand, want string }{
		{"S14 H14 D14 T5 T6", kings},
		{kings + " T5 T6", queens},
		{kings + " S13 H13 T5 T6", queens},
		{kings + queens + " T5 T6", knights},
		{kings + queens + knights + " S11 T5 T6", "S11 H11 D11 C11"},
	}
	for _, tt := range tests {
		d := dealWith(t, 5, 4, "S1 S2 S3", tt.hand, "T1 T2", "T3 T4", "T7 T8")
		taking(t, d, Garde)
		if got := SetOf(d.CallableCards()...); got != set(tt.want) || d.Phase() != Calling {
			t.Errorf("with %s: callable %v, want %s", tt.hand, got.Cards(), tt.want)
		}
	}
	if calm(t).CallableCards() != nil {
		t.Error("nothing to call with four players")
	}
}

func TestCall(t *testing.T) {
	base := func(b Bid) *Deal {
		d := dealWith(t, 5, 4, "D14 S2 S3", "S14 T5 T6", "T1 T2", "H14 T3 T4", "C14 T7 T8")
		taking(t, d, b)
		return d
	}
	tests := []struct {
		card    string
		bid     Bid
		partner int
		known   bool
	}{
		{"H14", Garde, 2, false},
		{"C14", GardeSans, 3, false},
		{"S14", Garde, -1, false},     // own king: alone, but the others do not know
		{"D14", Garde, -1, true},      // seen in the dog
		{"D14", GardeSans, -1, false}, // in the hidden dog
	}
	for _, tt := range tests {
		d := base(tt.bid)
		if d.DogShown() {
			t.Error("the dog must stay hidden until the call")
		}
		wantCode(t, d.Call(1, cards("H14")[0]), ErrNotYourTurn)
		wantCode(t, d.Call(0, cards("H13")[0]), ErrCardNotCallable)
		wantCode(t, d.Call(0, NoCard), ErrCardNotCallable)
		wantCode(t, d.Call(0, cards(tt.card)[0]), "")
		if d.Partner() != tt.partner || d.SidesKnown() != tt.known || d.CalledCard().String() != tt.card {
			t.Errorf("%s %v: partner %d, sides known %v", tt.card, tt.bid, d.Partner(), d.SidesKnown())
		}
		wantCode(t, d.Call(0, cards("H14")[0]), ErrWrongPhase)
	}
}

func TestDiscardChecks(t *testing.T) {
	d := dealWith(t, 4, 0, "S2 S3 H14 T9 H2 H3", "", "S1 S14 T1 T21 EX T5 S4 S5 S6 S7", "T2 T3", "T4 T6")
	wantCode(t, d.Discard(1, nil, false), ErrWrongPhase)
	taking(t, d, Petite)
	if SetOf(d.DiscardChoices()...).Intersect(set("H14 S14 T1 T5 T9 T21 EX")) != (CardSet{}) {
		t.Errorf("choices %v", d.DiscardChoices())
	}
	tests := []struct{ cards, code string }{
		{"S1 S2 S3 S4 S5", ErrBadDiscardCount},
		{"S1 S2 S3 S4 S5 S6 S7", ErrBadDiscardCount},
		{"S1 S2 S3 S4 S5 S5", ErrBadDiscardCount},
		{"S1 S2 S3 S4 S5 C13", ErrCardNotInHand},
		{"S1 S2 S3 S4 S5 H14", ErrCannotDiscardKing},
		{"S1 S2 S3 S4 S5 T1", ErrCannotDiscardOudler},
		{"S1 S2 S3 S4 S5 T21", ErrCannotDiscardOudler},
		{"S1 S2 S3 S4 S5 EX", ErrCannotDiscardOudler},
		{"S1 S2 S3 S4 S5 T9", ErrTrumpDiscardNotNeeded},
	}
	for _, tt := range tests {
		wantCode(t, d.Discard(1, cards(tt.cards), false), tt.code)
	}
	wantCode(t, d.Discard(2, cards("S1 S2 S3 S4 S5 S6"), false), ErrNotYourTurn)
	wantCode(t, d.Discard(1, cards("S1 S2 S3 S4 S5 S6"), false), "")
	if d.Hand(1).Len() != 18 || d.DiscardPile() != set("S1 S2 S3 S4 S5 S6") || !d.DiscardedTrumps().IsEmpty() {
		t.Error("the discard must leave the hand")
	}
	if d.DiscardChoices() != nil {
		t.Error("no more discard to choose")
	}
}

func TestDiscardWithForcedTrumps(t *testing.T) {
	// Four ordinary cards only (S1 S2 S3 H1): two trumps have to go.
	hand := "T1 T21 EX S14 H14 T2 T3 T4 T5 T6 T7 T8 T9 T10 T11 T12 S1 S2"
	d := dealWith(t, 4, 0, "S3 H1 T13 T14 D14 C14", "T15 T16", hand, "T17 T18", "T19 T20")
	taking(t, d, Garde)
	choices := SetOf(d.DiscardChoices()...)
	if choices != set("S1 S2 S3 H1 T2 T3 T4 T5 T6 T7 T8 T9 T10 T11 T12 T13 T14") {
		t.Errorf("choices %v", choices.Cards())
	}
	if o := d.Observe(1); o.TrumpsToDiscard != 2 || o.DiscardCount != 6 || o.DiscardChoices != choices {
		t.Errorf("observation says %d trumps, %d cards", o.TrumpsToDiscard, o.DiscardCount)
	}
	wantCode(t, d.Discard(1, cards("S1 S2 S3 T2 T3 T4"), false), ErrTrumpDiscardNotNeeded)
	wantCode(t, d.Discard(1, cards("S1 S2 S3 H1 T2 T21"), false), ErrCannotDiscardOudler)
	wantCode(t, d.Discard(1, cards("S1 S2 S3 H1 T2 T3"), true), "")
	if d.DiscardedTrumps() != set("T2 T3") || d.Turn() != 1 || !d.ChelemAnnounced() {
		t.Error("the two trumps must be public, and the announcer lead")
	}
	// The others see the two trumps, and know the taker has no ordinary card left.
	o := d.Observe(2)
	c := o.Constraints()
	if o.DiscardedTrumps != set("T2 T3") || !o.Discard.IsEmpty() || c.HiddenCount != 4 ||
		!c.Seats[1].Can.Intersect(ordinaryCards(AllCards())).IsEmpty() {
		t.Error("wrong deductions after a trump discard")
	}
}
