package tarot

import (
	"slices"
	"testing"
)

func TestPoigneeCards(t *testing.T) {
	tests := []struct {
		hand string
		size int
		want string
	}{
		{"T2 T3 T4 S1", 3, "T2 T3 T4"},
		{"T2 T3 T4 EX S1", 3, "T2 T3 T4"},          // the Excuse stays hidden when not needed
		{"T2 T3 EX S1", 3, "T2 T3 EX"},             // needed
		{"T1 T2 T3 T4 S1", 3, "T2 T3 T4"},          // the Petit is hidden first
		{"T1 T2 T3 T20 T21 EX S1", 3, "T2 T3 T20"}, // then the highest
		{"T1 T2 T3", 3, "T1 T2 T3"},
	}
	for _, tt := range tests {
		if got := PoigneeCards(set(tt.hand), tt.size); !slices.Equal(got, cards(tt.want)) {
			t.Errorf("%s: shows %v, want %s", tt.hand, got, tt.want)
		}
	}
}

func TestAvailablePoignees(t *testing.T) {
	simple, double, triple := SimplePoignee, DoublePoignee, TriplePoignee
	tests := []struct {
		players, trumps int
		excuse          bool
		want            []Poignee
	}{
		{4, 9, false, nil},
		{4, 9, true, []Poignee{simple}},
		{4, 10, false, []Poignee{simple}},
		{4, 12, true, []Poignee{simple, double}},
		{4, 15, false, []Poignee{simple, double, triple}},
		{3, 12, false, nil},
		{3, 13, false, []Poignee{simple}},
		{3, 15, false, []Poignee{simple, double}},
		{3, 17, true, []Poignee{simple, double, triple}},
		{5, 7, false, nil},
		{5, 8, false, []Poignee{simple}},
		{5, 10, false, []Poignee{simple, double}},
		{5, 13, false, []Poignee{simple, double, triple}},
	}
	for _, tt := range tests {
		var hand []Card
		for i := range tt.trumps {
			hand = append(hand, NewCard(Trumps, 20-i))
		}
		text := ""
		if tt.excuse {
			hand = append(hand, Excuse)
		}
		for _, c := range hand {
			text += c.String() + " "
		}
		// Seat 1 leads; the other trumps go to seat 0.
		d := dealWith(t, tt.players, 0, "", "T1 T21", text)
		if d.Cancelled() {
			t.Fatal("bad test deal")
		}
		wantCode(t, d.Bid(1, GardeContre), "")
		if tt.players == 5 {
			wantCode(t, d.Call(1, d.CallableCards()[0]), "")
		}
		if d.AvailablePoignees(1) != nil {
			t.Error("no handful before the play")
		}
		wantCode(t, d.Announce(1, false), "")
		if got := d.AvailablePoignees(1); !slices.Equal(got, tt.want) {
			t.Errorf("%d players, %d trumps, excuse %v: %v, want %v", tt.players, tt.trumps, tt.excuse, got, tt.want)
		}
		if d.AvailablePoignees(2) != nil {
			t.Error("not their turn")
		}
	}
}

// ruffing is a 4-player deal ready to play, seat 1 to lead and taker.
func ruffing(t *testing.T) *Deal {
	d := dealWith(t, 4, 0, "S1 S2 S3 S4 S5 S6",
		"C1 C2 C3 C4 C5 C6 C7 T4 T5 T6 H1 H2 H3 H4 H5 H6 H7 H8",
		"S7 T12 T1 T2 EX D1 D2 D3 D4 D5 D6 D7 D8 D9 D10 D11 D12 D13",
		"T3 T7 T9 T10 T11 H9 H10 H11 H12 H13 H14 C8 C9 C10 C11 C12 C13 C14",
		"T8 T13 T14 T15 T16 T17 T18 T19 T20 T21 S8 S9 S10 S11 S12 S13 S14 D14")
	taking(t, d, GardeSans)
	return d
}

func TestPlayErrorsAndBlockedCards(t *testing.T) {
	d := ruffing(t)
	wantCode(t, d.Play(1, cards("S7")[0], ""), ErrWrongPhase)
	if d.LegalCards() != nil || len(d.BlockedCards()) != 0 || d.BlockedReason() != "" {
		t.Error("nothing to play before the first trick")
	}
	wantCode(t, d.Announce(1, false), "")
	wantCode(t, d.Play(2, cards("T3")[0], ""), ErrNotYourTurn)
	wantCode(t, d.Play(1, cards("T3")[0], ""), ErrCardNotInHand)
	wantCode(t, d.Play(1, NoCard, ""), ErrCardNotInHand)
	wantCode(t, d.Play(1, cards("S7")[0], SimplePoignee), ErrPoigneeNotAvailable)
	if d.BlockedReason() != "" || len(d.LegalCards()) != 18 {
		t.Error("the leader may play anything")
	}
	_, err := d.CollectTrick()
	wantCode(t, err, ErrWrongPhase)

	wantCode(t, d.Play(1, cards("S7")[0], ""), "")
	// Seat 2 has no spade: it must ruff, with any trump.
	if d.BlockedReason() != ErrMustTrump || d.BlockedCards()[cards("H9")[0]] != ErrMustTrump {
		t.Errorf("reason %q", d.BlockedReason())
	}
	wantCode(t, d.Play(2, cards("H9")[0], ""), ErrMustTrump)
	wantCode(t, d.Play(2, cards("T7")[0], ""), "")
	// Seat 3 has spades: it must follow.
	if d.BlockedReason() != ErrMustFollowSuit {
		t.Errorf("reason %q", d.BlockedReason())
	}
	wantCode(t, d.Play(3, cards("T8")[0], SimplePoignee), ErrMustFollowSuit)
	wantCode(t, d.Play(3, cards("S8")[0], Poignee("huge")), ErrPoigneeNotAvailable)
	wantCode(t, d.Play(3, cards("S8")[0], SimplePoignee), "")
	if p := d.ShownPoignees(); len(p) != 1 || p[0].Seat != 3 || len(p[0].Cards) != 10 {
		t.Errorf("handfuls %v", p)
	}
	// Seat 0 has T4 T5 T6 only: it cannot go over T7, but must play a trump.
	if d.BlockedReason() != ErrMustTrump || !slices.Equal(d.LegalCards(), cards("T4 T5 T6")) {
		t.Errorf("reason %q, legal %v", d.BlockedReason(), d.LegalCards())
	}
	wantCode(t, d.Play(0, cards("T4")[0], ""), "")

	if d.Phase() != TrickDone || d.Turn() != -1 || d.CurrentTrick().Winner != 2 || d.LegalCards() != nil {
		t.Fatal("the trick should be complete and won by seat 2")
	}
	wantCode(t, d.Play(2, cards("T3")[0], ""), ErrWrongPhase)
	res, err := d.CollectTrick()
	wantCode(t, err, "")
	if res.Number != 1 || res.Leader != 1 || res.Winner != 2 || res.Points != 4 || res.Last ||
		res.ExcuseKeptBy != -1 || res.PetitLostBy != -1 || res.PetitAuBout != -1 {
		t.Errorf("trick result %+v", res)
	}
	if d.Turn() != 2 || d.Phase() != Playing || len(d.Tricks()) != 1 || d.CurrentTrick().Leader != 2 {
		t.Error("the winner must lead")
	}
}

// playTrick plays the cards in order and collects the trick.
func playTrick(t *testing.T, d *Deal, names string) TrickResult {
	t.Helper()
	for _, c := range cards(names) {
		wantCode(t, d.Play(d.Turn(), c, ""), "")
	}
	res, err := d.CollectTrick()
	wantCode(t, err, "")
	return res
}

func TestTrickEvents(t *testing.T) {
	d := ruffing(t)
	wantCode(t, d.Announce(1, false), "")
	// The taker leads the Petit and loses it to seat 3, a defender.
	if res := playTrick(t, d, "T1 T3 T8 T4"); res.Winner != 3 || res.PetitLostBy != 1 || res.Points != 12 {
		t.Errorf("unexpected %+v", res)
	}
	// Seat 3 leads a trump; the taker may only go over or play the Excuse.
	wantCode(t, d.Play(3, cards("T13")[0], ""), "")
	wantCode(t, d.Play(0, cards("T5")[0], ""), "")
	if d.BlockedReason() != ErrMustTrump { // T12 and T2 are both too low: any trump
		t.Errorf("reason %q", d.BlockedReason())
	}
	wantCode(t, d.Play(1, Excuse, ""), "")
	wantCode(t, d.Play(2, cards("T7")[0], ""), "")
	if res, _ := d.CollectTrick(); res.ExcuseKeptBy != 1 || res.Winner != 3 {
		t.Errorf("unexpected %+v", res)
	}
	// Seat 3 leads a spade: seat 0 ruffs with its last trump, seat 1 follows, seat 2 must ruff.
	wantCode(t, d.Play(3, cards("S14")[0], ""), "")
	wantCode(t, d.Play(0, cards("T6")[0], ""), "")
	wantCode(t, d.Play(1, cards("S7")[0], ""), "")
	if d.BlockedReason() != ErrMustTrump || len(d.LegalCards()) != 3 { // T9 T10 T11 all go over T6
		t.Errorf("reason %q legal %v", d.BlockedReason(), d.LegalCards())
	}
}

func TestMustOvertrumpIsTheReasonShown(t *testing.T) {
	d := ruffing(t)
	wantCode(t, d.Announce(1, false), "")
	wantCode(t, d.Play(1, cards("S7")[0], ""), "")
	wantCode(t, d.Play(2, cards("T3")[0], ""), "")
	wantCode(t, d.Play(3, cards("S8")[0], ""), "")
	if d.BlockedReason() != ErrMustTrump { // T4 T5 T6 all go over T3
		t.Errorf("reason %q", d.BlockedReason())
	}
	d = ruffing(t)
	wantCode(t, d.Announce(1, false), "")
	wantCode(t, d.Play(1, cards("T2")[0], ""), "")
	wantCode(t, d.Play(2, cards("T9")[0], ""), "")
	if d.BlockedReason() != ErrMustOvertrump { // T8 is too low, spades are refused too
		t.Errorf("reason %q", d.BlockedReason())
	}
	wantCode(t, d.Play(3, cards("T8")[0], ""), ErrMustOvertrump)
	wantCode(t, d.Play(3, cards("S8")[0], ""), ErrMustTrump)
}

// fivePlayers is a garde by seat 0, which calls the king of hearts of seat 2.
func fivePlayers(t *testing.T) *Deal {
	d := dealWith(t, 5, 4, "S1 S2 S3",
		"H1 H2 H3 T21 T20 T19 T18 S4 S5 S6 D1 D2 D3 C14 C13",
		"H4 H5 T1 T2 S7 S8 S9 S10 S11 S12 S13 S14 C1 C2 C3",
		"H14 H6 EX T3 T4 T5 D4 D5 D6 D7 D8 D9 D10 D11 D12",
		"H13 H7 H8 T6 T7 T8 D13 D14 C4 C5 C6 C7 C8 C9 C10",
		"H9 H10 H11 H12 T9 T10 T11 T12 T13 T14 T15 T16 T17 C11 C12")
	taking(t, d, Garde)
	wantCode(t, d.Call(0, cards("H14")[0]), "")
	wantCode(t, d.Discard(0, cards("S1 S2 S3"), false), "")
	return d
}

func TestCalledSuitOnFirstTrick(t *testing.T) {
	d := fivePlayers(t)
	if d.BlockedReason() != ErrCalledSuitForbidden || d.BlockedCards()[cards("H1")[0]] != ErrCalledSuitForbidden {
		t.Errorf("reason %q", d.BlockedReason())
	}
	wantCode(t, d.Play(0, cards("H1")[0], ""), ErrCalledSuitForbidden)
	playTrick(t, d, "C14 C1 EX C4 C11")
	if d.BlockedReason() != "" { // from the second trick on, hearts are allowed
		t.Errorf("reason %q", d.BlockedReason())
	}
	playTrick(t, d, "H1 H4 H14 H7 H9")
}

func TestSecretPartnerDoesNotLeakInEvents(t *testing.T) {
	d := fivePlayers(t)
	// Seat 2 is the partner: they keep the Excuse like anybody would.
	if res := playTrick(t, d, "C14 C1 EX C4 C11"); res.ExcuseKeptBy != 2 {
		t.Errorf("unexpected %+v", res)
	}
	// The Petit is lost to the attack, but nobody can be sure of the sides yet.
	if res := playTrick(t, d, "T18 T1 T3 T6 T9"); res.PetitLostBy != -1 || d.SidesKnown() {
		t.Errorf("unexpected %+v", res)
	}
	if d.Observe(1).Partner != -1 || d.Observe(0).Partner != -1 {
		t.Error("the partner is still secret")
	}
	if o := d.Observe(2); o.Partner != 2 || !o.IAmPartner {
		t.Error("the partner knows")
	}
	playTrick(t, d, "H1 H4 H14 H7 H9")
	for s := range 5 {
		if o := d.Observe(s); o.Partner != 2 || o.IAmPartner != (s == 2) || o.TakerAlone {
			t.Errorf("seat %d should know the partner", s)
		}
	}
	if !d.SidesKnown() {
		t.Error("the sides are public once the king is played")
	}
}
