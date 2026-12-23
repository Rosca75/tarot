package tarot

import "testing"

func TestLegalPlays(t *testing.T) {
	const none = NoCard
	tests := []struct {
		name   string
		hand   string
		trick  string
		ban    Card
		legal  string
		reason map[string]string // for some refused cards
	}{
		{"lead anything", "S1 H2 T3 EX", "", none, "S1 H2 T3 EX", nil},
		{"follow suit", "S1 S9 H2 T3 EX", "0:S5", none, "S1 S9 EX",
			map[string]string{"H2": ErrMustFollowSuit, "T3": ErrMustFollowSuit}},
		{"follow suit even when it was ruffed", "S1 T21", "0:S5 1:T3", none, "S1",
			map[string]string{"T21": ErrMustFollowSuit}},
		{"ruff when void", "H2 T3 T9 EX", "0:S5", none, "T3 T9 EX", map[string]string{"H2": ErrMustTrump}},
		{"overtrump when ruffing", "H2 T3 T9 T12 EX", "0:S5 1:T8", none, "T9 T12 EX",
			map[string]string{"H2": ErrMustTrump, "T3": ErrMustOvertrump}},
		{"undertrump when nothing better", "H2 T3 T7", "0:S5 1:T8", none, "T3 T7",
			map[string]string{"H2": ErrMustTrump}},
		{"highest trump counts, not the last one", "T9 T11", "0:S5 1:T10 2:T4", none, "T11",
			map[string]string{"T9": ErrMustOvertrump}},
		{"no suit, no trump: discard anything", "H2 D4 EX", "0:S5 1:T8", none, "H2 D4 EX", nil},
		{"trump led: go over", "S1 T3 T9 EX", "0:T5", none, "T9 EX",
			map[string]string{"S1": ErrMustTrump, "T3": ErrMustOvertrump}},
		{"trump led: only lower trumps", "S1 T3 T4 EX", "0:T5", none, "T3 T4 EX",
			map[string]string{"S1": ErrMustTrump}},
		{"trump led: no trump", "S1 H3", "0:T5", none, "S1 H3", nil},
		{"trump led, a suit card in between", "S1 T3 T9", "0:T5 1:S14", none, "T9",
			map[string]string{"S1": ErrMustTrump}},
		{"the Petit has to be played", "S1 T1", "0:T5", none, "T1", map[string]string{"S1": ErrMustTrump}},
		{"Excuse led: free choice", "S1 H3 T4", "0:EX", none, "S1 H3 T4", nil},
		{"Excuse led, the second card sets the suit", "S1 H3 T4", "0:EX 1:H9", none, "H3",
			map[string]string{"S1": ErrMustFollowSuit}},
		{"Excuse led, then a trump", "S1 H3 T4", "0:EX 1:T2", none, "T4", map[string]string{"S1": ErrMustTrump}},
		{"Excuse in the middle changes nothing", "S1 T4", "0:H9 1:EX", none, "T4", nil},
		{"only the Excuse", "EX", "0:S5 1:T8", none, "EX", nil},
		{"only the Excuse, leading", "EX", "", none, "EX", nil},
		{"Excuse and unrelated suits, trump led", "EX S4", "0:T8", none, "EX S4", nil},
		{"called suit banned", "S1 S13 H3 T4 EX", "", cards("S14")[0], "H3 T4 EX",
			map[string]string{"S1": ErrCalledSuitForbidden, "S13": ErrCalledSuitForbidden}},
		{"called card itself allowed", "S1 S14 H3", "", cards("S14")[0], "S14 H3",
			map[string]string{"S1": ErrCalledSuitForbidden}},
		{"called queen", "S1 S13 S14 H3", "", cards("S13")[0], "S13 H3",
			map[string]string{"S14": ErrCalledSuitForbidden}},
		{"nothing but the called suit", "S1 S13", "", cards("S14")[0], "S1 S13", nil},
		{"the ban is for the leader only", "S1 H3", "0:EX", cards("S14")[0], "S1 H3", nil},
		{"following in the called suit", "S1 H3", "0:S14", cards("S14")[0], "S1", nil},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			hand, trick := set(tt.hand), plays(tt.trick)
			got := LegalPlays(hand, trick, tt.ban)
			if got != set(tt.legal) {
				t.Errorf("legal = %v, want %s", got.Cards(), tt.legal)
			}
			for _, c := range hand.Cards() {
				why := WhyBlocked(hand, trick, tt.ban, c)
				if (why == "") != got.Has(c) {
					t.Errorf("WhyBlocked(%v) = %q but legal is %v", c, why, got.Has(c))
				}
				if want, ok := tt.reason[c.String()]; ok && why != want {
					t.Errorf("WhyBlocked(%v) = %q, want %q", c, why, want)
				}
			}
		})
	}
	if WhyBlocked(set("S1"), nil, NoCard, cards("S2")[0]) != ErrCardNotInHand {
		t.Error("a card that is not held must be refused")
	}
}

func TestTrickWinner(t *testing.T) {
	tests := []struct {
		trick  string
		winner int
	}{
		{"", -1},
		{"2:EX", -1},
		{"2:EX 3:H2", 3},
		{"2:EX 3:H2 0:H9 1:S14", 0},
		{"0:S5 1:S9 2:S14 3:S1", 2},
		{"0:S5 1:H14 2:D14 3:C14", 0},
		{"0:S14 1:T1 2:S13 3:S12", 1},
		{"0:S14 1:T4 2:T9 3:T7", 2},
		{"3:T9 0:T21 1:T3 2:EX", 0},
		{"3:T9 0:H14 1:T3 2:EX", 3},
		{"4:C2 0:C3 1:EX 2:C10 3:C11", 3},
	}
	for _, tt := range tests {
		if got := TrickWinner(plays(tt.trick)); got != tt.winner {
			t.Errorf("TrickWinner(%s) = %d, want %d", tt.trick, got, tt.winner)
		}
	}
	if LedSuit(plays("2:EX 3:H2 0:T3")) != Hearts || LedSuit(plays("2:EX")) != ExcuseSuit {
		t.Error("wrong led suit")
	}
}

func TestLegalPlaysDoesNotAllocate(t *testing.T) {
	hand, trick := set("S1 S9 H2 T3 T9 T12 EX"), plays("0:D5 1:T8")
	n := testing.AllocsPerRun(100, func() {
		if LegalPlays(hand, trick, NoCard).Len() == 0 || TrickWinner(trick) != 1 {
			t.Fatal("wrong result")
		}
	})
	if n != 0 {
		t.Errorf("%v allocations", n)
	}
}
