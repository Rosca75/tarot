package tarot

import (
	"encoding/json"
	"slices"
	"testing"
)

func TestDeckValues(t *testing.T) {
	var total Half
	seen := map[string]bool{}
	for c := Card(0); c < DeckSize; c++ {
		total += c.Value()
		seen[c.String()] = true
		back, err := ParseCard(c.String())
		if err != nil || back != c {
			t.Errorf("ParseCard(%s) = %v, %v", c, back, err)
		}
		if got := NewCard(c.Suit(), c.Rank()); got != c {
			t.Errorf("NewCard(%v, %d) = %v, want %v", c.Suit(), c.Rank(), got, c)
		}
	}
	if total != TotalHalf || AllCards().Points() != TotalHalf {
		t.Errorf("deck is worth %d half-points, want 182", total)
	}
	if len(seen) != DeckSize {
		t.Errorf("%d distinct names, want 78", len(seen))
	}
}

func TestCardProperties(t *testing.T) {
	tests := []struct {
		name   string
		num    Card
		suit   Suit
		rank   int
		value  Half
		oudler bool
		trump  bool
	}{
		{"S1", 0, Spades, 1, 1, false, false},
		{"S14", 13, Spades, King, 9, false, false},
		{"H13", 26, Hearts, Queen, 7, false, false},
		{"D12", 39, Diamonds, Knight, 5, false, false},
		{"C11", 52, Clubs, Jack, 3, false, false},
		{"C10", 51, Clubs, 10, 1, false, false},
		{"T1", 56, Trumps, 1, 9, true, true},
		{"T2", 57, Trumps, 2, 1, false, true},
		{"T14", 69, Trumps, 14, 1, false, true},
		{"T21", 76, Trumps, 21, 9, true, true},
		{"EX", 77, ExcuseSuit, 0, 9, true, false},
	}
	for _, tt := range tests {
		c := cards(tt.name)[0]
		if c != tt.num || c.Suit() != tt.suit || c.Rank() != tt.rank || c.Value() != tt.value ||
			c.IsOudler() != tt.oudler || c.IsTrump() != tt.trump || c.IsExcuse() != (tt.name == "EX") {
			t.Errorf("%s: num %d suit %v rank %d value %d oudler %v trump %v", tt.name, c, c.Suit(),
				c.Rank(), c.Value(), c.IsOudler(), c.IsTrump())
		}
	}
}

func TestBadCards(t *testing.T) {
	for _, s := range []string{"", "S", "S0", "S15", "S01", "T0", "T22", "T+5", "X3", "EX1", "ex", "S1 "} {
		if c, err := ParseCard(s); err == nil {
			t.Errorf("ParseCard(%q) = %v, want an error", s, c)
		}
	}
	if NewCard(Spades, 15) != NoCard || NewCard(Trumps, 0) != NoCard || NewCard(Suit(9), 1) != NoCard {
		t.Error("NewCard accepts impossible cards")
	}
	if NoCard.String() != "" || Suit(9).String() != "?" || Bid(9).String() != "?" {
		t.Error("wrong text for invalid values")
	}
}

func TestTextRoundTrip(t *testing.T) {
	type all struct {
		C []Card
		N Card
		B []Bid
		S CardSet
	}
	in := all{cards("S1 EX T21"), NoCard, []Bid{Pass, Petite, Garde, GardeSans, GardeContre}, set("H3 EX")}
	b, err := json.Marshal(in)
	if err != nil {
		t.Fatal(err)
	}
	want := `{"C":["S1","EX","T21"],"N":"","B":["pass","petite","garde","gardeSans","gardeContre"],"S":["H3","EX"]}`
	if string(b) != want {
		t.Errorf("got %s", b)
	}
	var out all
	if err := json.Unmarshal(b, &out); err != nil {
		t.Fatal(err)
	}
	if !slices.Equal(in.C, out.C) || out.N != NoCard || !slices.Equal(in.B, out.B) || in.S != out.S {
		t.Errorf("round trip gives %+v", out)
	}
	for _, bad := range []string{`{"C":["Z1"]}`, `{"B":["grande"]}`, `{"S":["T99"]}`, `{"S":3}`} {
		if json.Unmarshal([]byte(bad), &out) == nil {
			t.Errorf("%s accepted", bad)
		}
	}
	if _, err := json.Marshal(Bid(12)); err == nil {
		t.Error("an invalid bid can be written")
	}
}

func TestCardSet(t *testing.T) {
	// Compare with a plain map, on random sets.
	rng := NewRand(1)
	for range 2000 {
		var s CardSet
		ref := map[Card]bool{}
		for range rng.IntN(100) {
			c := Card(rng.IntN(DeckSize))
			if rng.IntN(3) == 0 {
				s.Remove(c)
				delete(ref, c)
			} else {
				s.Add(c)
				ref[c] = true
			}
		}
		list := s.Cards()
		if len(list) != len(ref) || s.Len() != len(ref) || s.IsEmpty() != (len(ref) == 0) {
			t.Fatalf("%v has the wrong length", list)
		}
		for i, c := range list {
			if !ref[c] || !s.Has(c) || s.Nth(i) != c || (i > 0 && list[i-1] >= c) {
				t.Fatalf("card %v is wrong in %v", c, list)
			}
		}
		if len(list) > 0 && (s.Lowest() != list[0] || s.Highest() != list[len(list)-1]) {
			t.Fatalf("lowest %v highest %v in %v", s.Lowest(), s.Highest(), list)
		}
	}
	var empty CardSet
	if empty.Lowest() != NoCard || empty.Highest() != NoCard || empty.Pop() != NoCard || empty.Nth(0) != NoCard {
		t.Error("an empty set should give NoCard")
	}
	empty.Add(NoCard)
	empty.Add(100)
	empty.Remove(NoCard)
	if !empty.IsEmpty() || empty.Has(NoCard) || AllCards().Has(DeckSize) {
		t.Error("invalid cards must be ignored")
	}
}

func TestCardSetAlgebra(t *testing.T) {
	a, b := set("S1 H2 T9 T10 EX"), set("H2 T10 T21")
	if a.Union(b) != set("S1 H2 T9 T10 T21 EX") || a.Intersect(b) != set("H2 T10") || a.Minus(b) != set("S1 T9 EX") {
		t.Error("union, intersect or minus is wrong")
	}
	if !a.Contains(set("S1 EX")) || a.Contains(b) || a.OfSuit(Trumps) != set("T9 T10") {
		t.Error("contains or ofSuit is wrong")
	}
	if TrumpsAbove(0) != SuitCards(Trumps) || TrumpsAbove(-3).Len() != 21 || TrumpsAbove(19) != set("T20 T21") ||
		!TrumpsAbove(21).IsEmpty() || !TrumpsAbove(30).IsEmpty() {
		t.Error("TrumpsAbove is wrong")
	}
	got := set("S1 S14 H3 D7 C9 T1 T21 EX").Display()
	if !slices.Equal(got, cards("EX T21 T1 S14 S1 H3 C9 D7")) {
		t.Errorf("display order: %v", got)
	}
}

func TestRules(t *testing.T) {
	for _, tt := range []struct {
		n, hand, dog, packet int
		sizes                [3]int
	}{{3, 24, 6, 4, [3]int{13, 15, 18}}, {4, 18, 6, 3, [3]int{10, 13, 15}}, {5, 15, 3, 3, [3]int{8, 10, 13}}} {
		r := Rules{Players: tt.n}
		if r.HandSize() != tt.hand || r.DogSize() != tt.dog || r.PacketSize() != tt.packet || r.PoigneeSizes() != tt.sizes {
			t.Errorf("wrong sizes for %d players", tt.n)
		}
		if r.HandSize()*tt.n+r.DogSize() != DeckSize {
			t.Errorf("%d players do not use 78 cards", tt.n)
		}
		if r.PoigneeSize(TriplePoignee) != tt.sizes[2] || r.PoigneeSize(NoPoignee) != 0 {
			t.Errorf("PoigneeSize is wrong for %d players", tt.n)
		}
	}
	if Target(0) != 112 || Target(1) != 102 || Target(2) != 82 || Target(3) != 72 {
		t.Error("wrong targets")
	}
	if NoPoignee.Points() != 0 || TriplePoignee.Points() != 40 || Bid(-1).Multiplier() != 0 {
		t.Error("wrong bonus or multiplier")
	}
}
