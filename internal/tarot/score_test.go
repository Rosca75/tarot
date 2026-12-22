package tarot

import (
	"slices"
	"testing"
)

// handTally builds the end of a deal by hand: only what settle looks at.
func handTally(points float64, oudlers string, won int) tally {
	t := newTally(attackOf(0, -1), 18, Garde, CardSet{})
	t.points, t.oudlers = Half(points*2), set(oudlers)
	t.done, t.won = 18, won
	return t
}

func TestSettle(t *testing.T) {
	const two = "T1 T21"
	tests := []struct {
		name     string
		points   float64
		oudlers  string
		won      int
		petit    int // who wins the last trick with the Petit: 0 attack, 1 defence, -1 no bonus
		bid      Bid
		chelem   bool
		poignees int
		made     bool
		diff     int
		want     int // per defender
	}{
		{"petite just made", 41, two, 9, -1, Petite, false, 0, true, 0, 25},
		{"petite made by 8", 49, two, 9, -1, Petite, false, 0, true, 8, 33},
		{"garde made by 8", 49, two, 9, -1, Garde, false, 0, true, 8, 66},
		{"garde sans", 49, two, 9, -1, GardeSans, false, 0, true, 8, 132},
		{"garde contre", 49, two, 9, -1, GardeContre, false, 0, true, 8, 198},
		{"lost by 1", 40, two, 9, -1, Garde, false, 0, false, 1, -52},
		{"40.5 for 41 is lost by 1", 40.5, two, 9, -1, Garde, false, 0, false, 1, -52},
		{"39.5 for 41 is lost by 2", 39.5, two, 9, -1, Garde, false, 0, false, 2, -54},
		{"41.5 for 41 is made by 1", 41.5, two, 9, -1, Garde, false, 0, true, 1, 52},
		{"42.5 for 41 is made by 2", 42.5, two, 9, -1, Garde, false, 0, true, 2, 54},
		{"no oudler: 56", 56, "", 9, -1, Petite, false, 0, true, 0, 25},
		{"no oudler: 55", 55, "", 9, -1, Petite, false, 0, false, 1, -26},
		{"one oudler: 51", 51, "T21", 9, -1, Petite, false, 0, true, 0, 25},
		{"one oudler: 50.5", 50.5, "T21", 9, -1, Petite, false, 0, false, 1, -26},
		{"three oudlers: 36", 36, "T1 T21 EX", 9, -1, Petite, false, 0, true, 0, 25},
		{"three oudlers: 35", 35, "T1 T21 EX", 9, -1, Petite, false, 0, false, 1, -26},
		{"petit au bout for the winner", 49, two, 9, 0, Garde, false, 0, true, 8, 86},
		{"petit au bout for the loser", 33, two, 9, 0, Garde, false, 0, false, 8, -46},
		{"petit au bout for the defence, made", 49, two, 9, 1, Garde, false, 0, true, 8, 46},
		{"petit au bout for the defence, lost", 33, two, 9, 1, Garde, false, 0, false, 8, -86},
		{"handful, made", 49, two, 9, -1, Garde, false, 20, true, 8, 86},
		{"handful, lost, whoever showed it", 33, two, 9, -1, Garde, false, 20, false, 8, -86},
		{"two handfuls are not multiplied", 49, two, 9, -1, GardeContre, false, 50, true, 8, 248},
		{"slam not announced", 91, "T1 T21 EX", 18, -1, Garde, false, 0, true, 55, 360},
		{"slam announced", 91, "T1 T21 EX", 18, -1, Garde, true, 0, true, 55, 560},
		{"slam announced and failed, contract made", 80, "T1 T21 EX", 17, -1, Garde, true, 0, true, 44, -62},
		{"slam announced and failed, contract lost", 40, two, 9, -1, Garde, true, 0, false, 1, -252},
		{"slam by the defence", 0, "", 0, -1, Garde, false, 0, false, 56, -362},
		{"slam by the defence against an announced one", 0, "", 0, -1, Garde, true, 0, false, 56, -362},
		{"everything at once", 91, "T1 T21 EX", 18, 0, GardeContre, true, 40, true, 55, 980},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			ta := handTally(tt.points, tt.oudlers, tt.won)
			if tt.petit >= 0 {
				ta.petitTrick, ta.petitWinner = 17, tt.petit
			}
			r := settle(&ta, tt.bid, tt.chelem, tt.poignees)
			if r.Made != tt.made || r.Diff != tt.diff || r.PerDefender != tt.want || r.Base != 25+tt.diff {
				t.Errorf("made %v diff %d base %d per defender %d, want %v %d %d",
					r.Made, r.Diff, r.Base, r.PerDefender, tt.made, tt.diff, tt.want)
			}
		})
	}
}

func TestShares(t *testing.T) {
	tests := []struct {
		players, taker, partner int
		want                    []int
	}{
		{3, 1, -1, []int{-1, 2, -1}},
		{4, 0, -1, []int{3, -1, -1, -1}},
		{5, 4, 1, []int{-1, 1, -1, -1, 2}},
		{5, 4, -1, []int{-1, -1, -1, -1, 4}},
	}
	for _, tt := range tests {
		var got []int
		for s := range tt.players {
			got = append(got, share(tt.players, s, tt.taker, tt.partner))
		}
		if !slices.Equal(got, tt.want) {
			t.Errorf("%d players, partner %d: %v, want %v", tt.players, tt.partner, got, tt.want)
		}
	}
}

// TestExcuseAndPetit plays short imaginary deals of three tricks, 4 players,
// seat 0 being the taker: the end-of-deal rules only depend on the last tricks.
func TestExcuseAndPetit(t *testing.T) {
	tests := []struct {
		name    string
		partner int
		tricks  []string
		winners []int
		points  Half // of the attack, in half-points
		oudlers string
		petit   int
	}{
		{"attack keeps the Excuse in a lost trick", -1,
			[]string{"0:EX 1:H2 2:H3 3:H4", "3:S1 0:S14 1:S2 2:S3", "0:D1 1:D2 2:D3 3:D4"},
			[]int{3, 0, 3}, 8 + 12, "EX", 0},
		{"defence keeps the Excuse in a lost trick", -1,
			[]string{"0:S14 1:EX 2:H3 3:H4", "0:D1 1:D2 2:D3 3:D4", "3:C1 0:C2 1:C3 2:C4"},
			[]int{0, 3, 2}, 20 - 8, "", 0},
		{"Excuse in a trick won by its own side: nothing moves", -1,
			[]string{"0:H1 1:EX 2:H3 3:H4", "3:D1 0:D14 1:D2 2:D3", "0:C1 1:C2 2:C3 3:C4"},
			[]int{3, 0, 3}, 12, "", 0},
		{"partner plays it, defence wins the trick", 2,
			[]string{"0:H1 1:H5 2:EX 3:H4", "1:D1 2:D14 3:D2 0:D3", "2:C1 3:C2 0:C3 1:C4"},
			[]int{1, 2, 1}, 8 + 12, "EX", 0},
		{"attack loses the Excuse in the last trick", -1,
			[]string{"0:S14 1:S2 2:S3 3:S4", "0:D1 1:D2 2:D3 3:D4", "3:C1 0:EX 1:C3 2:C4"},
			[]int{0, 3, 2}, 12, "", 0},
		{"defence loses it too, even in a trick it wins", -1,
			[]string{"0:S14 1:S2 2:S3 3:S4", "0:D1 1:D2 2:D3 3:D4", "3:C1 0:C2 1:EX 2:C4"},
			[]int{0, 3, 2}, 12 + 8, "EX", 0},
		{"defence loses it in a last trick won by the attack", -1,
			[]string{"0:S1 1:S2 2:S3 3:S4", "3:D1 0:D5 1:D3 2:D4", "0:C10 1:EX 2:C3 3:C4"},
			[]int{3, 0, 0}, 4 + 12, "EX", 0},
		{"slam of the attack: the Excuse wins the last trick", -1,
			[]string{"0:S14 1:S2 2:S3 3:S4", "0:T1 1:D2 2:D3 3:D4", "0:EX 1:C5 2:C3 3:C4"},
			[]int{0, 0, 0}, 12 + 12 + 12, "T1 EX", 1},
		{"same with a partner who leads the last trick", 2,
			[]string{"0:S14 1:S2 2:S3 3:S4", "0:T1 1:D2 2:T9 3:D4", "2:C1 3:C5 0:EX 1:C4"},
			[]int{0, 2, 0}, 12 + 12 + 12, "T1 EX", 1},
		{"slam of the defence finishing with the Excuse", -1,
			[]string{"0:S1 1:S2 2:S3 3:S4", "3:T1 0:D2 1:D3 2:D4", "3:EX 0:T5 1:C3 2:C4"},
			[]int{3, 3, 3}, 0, "", 0},
		{"no trick at all: the Excuse of the attack is lost", -1,
			[]string{"0:S1 1:S2 2:S3 3:S4", "3:D4 0:EX 1:D2 2:D3", "3:C6 0:C5 1:C3 2:C4"},
			[]int{3, 3, 3}, 0, "", 0},
		{"no trick at all: the Excuse of the defence is lost", -1,
			[]string{"0:S14 1:S2 2:S3 3:S4", "0:T9 1:EX 2:D3 3:D4", "0:T8 1:C5 2:C3 3:C4"},
			[]int{0, 0, 0}, 12 + 12 + 4, "EX", 0},
		{"Petit won at the end by the attack", -1,
			[]string{"0:S1 1:S2 2:S3 3:S4", "3:D1 0:D5 1:D2 2:D3", "0:T1 1:C5 2:C3 3:C4"},
			[]int{3, 0, 0}, 4 + 12, "T1", 1},
		{"Petit of the attack taken at the end by the defence", -1,
			[]string{"0:S5 1:S2 2:S3 3:S4", "0:D1 1:D5 2:D2 3:D3", "1:T9 2:C5 3:C3 0:T1"},
			[]int{0, 1, 1}, 4, "", -1},
		{"Petit of the defence taken at the end by the attack", -1,
			[]string{"0:S5 1:S2 2:S3 3:S4", "0:D1 1:D5 2:D2 3:D3", "1:T1 2:C5 3:C3 0:T9"},
			[]int{0, 1, 0}, 4 + 12, "T1", 1},
		{"Petit before the last trick: no bonus", -1,
			[]string{"0:S1 1:S2 2:S3 3:S4", "3:D1 0:T1 1:D2 2:D3", "0:T9 1:C5 2:C3 3:C4"},
			[]int{3, 0, 0}, 12 + 4, "T1", 0},
		{"Petit before the last trick of an ordinary slam: no bonus", -1,
			[]string{"0:S5 1:S2 2:S3 3:S4", "0:T1 1:D1 2:D2 3:D3", "0:T9 1:C5 2:C3 3:C4"},
			[]int{0, 0, 0}, 4 + 12 + 4, "T1", 0},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			ta := newTally(attackOf(0, tt.partner), 3, GardeContre, CardSet{})
			for i, trick := range tt.tricks {
				if w := ta.add(plays(trick)); w != tt.winners[i] {
					t.Errorf("trick %d won by %d, want %d", i+1, w, tt.winners[i])
				}
			}
			points, oudlers := ta.settled()
			if points != tt.points || oudlers != set(tt.oudlers) || ta.petitAuBout() != tt.petit {
				t.Errorf("points %d oudlers %v petit %d, want %d %s %d",
					points, oudlers.Cards(), ta.petitAuBout(), tt.points, tt.oudlers, tt.petit)
			}
		})
	}
}

func TestHiddenDogGoesToTheRightSide(t *testing.T) {
	dog := set("S14 T21 H1 H2 H3 H4") // 22 half-points
	for _, tt := range []struct {
		bid    Bid
		points Half
		count  int
	}{{Petite, 22, 1}, {Garde, 22, 1}, {GardeSans, 22, 1}, {GardeContre, 0, 0}} {
		ta := newTally(attackOf(0, -1), 18, tt.bid, dog)
		if p, o := ta.settled(); p != tt.points || o.Len() != tt.count {
			t.Errorf("%v: %d half-points and %d oudlers", tt.bid, p, o.Len())
		}
	}
}
