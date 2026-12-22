package tarot

import (
	"math"
	"math/rand/v2"
	"slices"
	"testing"
)

// refCount is what refScore finds on the table at the end of a deal.
type refCount struct {
	d                                   *Deal
	won                                 map[bool][]Card // true: attack
	count                               map[bool]int    // tricks
	excuseSeat, excuseTrick, petitTrick int
	last                                int // index of the last trick
}

func (r *refCount) attacker(s int) bool { return s == r.d.Taker() || s == r.d.Partner() }

// newRefCount puts the cards of the tricks, then the dog or discard, in two piles.
func newRefCount(d *Deal) *refCount {
	r := &refCount{d: d, won: map[bool][]Card{}, count: map[bool]int{}, excuseSeat: -1, excuseTrick: -1, petitTrick: -1}
	for i, trick := range d.Tricks() {
		side := r.attacker(trick.Winner)
		r.last = i
		r.count[side]++
		for _, p := range trick.Plays {
			r.won[side] = append(r.won[side], p.Card)
			if p.Card == Excuse {
				r.excuseSeat, r.excuseTrick = p.Seat, i
			}
			if p.Card == Petit {
				r.petitTrick = i
			}
		}
	}
	return r
}

// giveExcuse swaps the Excuse with any card worth half a point, if its owner
// did not win the trick where it was played.
func (r *refCount) giveExcuse(t *testing.T) {
	if r.excuseSeat < 0 {
		return
	}
	owner := r.attacker(r.excuseSeat)
	slam := r.count[owner] == r.last+1
	if r.count[owner] == 0 || (r.excuseTrick == r.last && !slam) {
		owner = !owner
	}
	if i := slices.Index(r.won[!owner], Excuse); i >= 0 {
		j := slices.IndexFunc(r.won[owner], func(c Card) bool { return c.Value() == 1 })
		if j < 0 {
			t.Fatal("no small card to give in exchange")
		}
		r.won[owner][j], r.won[!owner][i] = r.won[!owner][i], r.won[owner][j]
	}
}

// points counts the pile of the attack, and its oudlers.
func (r *refCount) points(t *testing.T) (points Half, bouts int) {
	aside := r.d.DiscardPile().Cards()
	if r.d.Contract() > Garde {
		aside = r.d.Dog().Cards()
	}
	side := r.d.Contract() != GardeContre
	r.won[side] = append(r.won[side], aside...)
	total := Half(0)
	for side, list := range r.won {
		for _, c := range list {
			total += c.Value()
			if side {
				points += c.Value()
				if c.IsOudler() {
					bouts++
				}
			}
		}
	}
	if total != 182 || len(r.won[true])+len(r.won[false]) != DeckSize {
		t.Fatal("cards or points lost")
	}
	return points, bouts
}

// petit returns +10, -10 or 0 for the Petit au bout.
func (r *refCount) petit() int {
	slamExcuse := r.count[true] == r.last+1 && r.excuseTrick == r.last && r.attacker(r.excuseSeat)
	if r.petitTrick < 0 || (r.petitTrick != r.last && !(r.petitTrick == r.last-1 && slamExcuse)) {
		return 0
	}
	if r.attacker(r.d.Tricks()[r.petitTrick].Winner) {
		return 10
	}
	return -10
}

// refScore is a second, deliberately simple, implementation of the scoring: it
// moves real cards between two piles, as people do at a table. The property
// test compares it with the engine.
func refScore(t *testing.T, d *Deal) (perDefender int, points Half) {
	r := newRefCount(d)
	r.giveExcuse(t)
	points, bouts := r.points(t)
	diff := float64(points)/2 - []float64{56, 51, 41, 36}[bouts]
	sign := 1
	if diff < 0 {
		sign, diff = -1, -diff
	}
	mult := map[Bid]int{Petite: 1, Garde: 2, GardeSans: 4, GardeContre: 6}[d.Contract()]
	total := (sign*(25+int(math.Ceil(diff))) + r.petit()) * mult
	for _, p := range d.ShownPoignees() {
		total += sign * map[Poignee]int{"simple": 20, "double": 30, "triple": 40}[p.Level]
	}
	switch {
	case r.count[false] == 0 && d.ChelemAnnounced():
		total += 400
	case r.count[false] == 0:
		total += 200
	case r.count[true] == 0 || d.ChelemAnnounced():
		total -= 200
	}
	return total, points
}

// checkScored verifies everything that must be true of any finished deal.
func checkScored(t *testing.T, d *Deal) {
	t.Helper()
	n, r := d.Players(), d.Result()
	seen := d.DiscardPile()
	if !d.Contract().ShowsDog() {
		seen = d.Dog()
	}
	count := seen.Len()
	next := (d.Dealer() + 1) % n
	if d.ChelemAnnounced() {
		next = d.Taker()
	}
	for i, trick := range d.Tricks() {
		if trick.Leader != next || trick.Plays[0].Seat != next || len(trick.Plays) != n {
			t.Fatalf("trick %d led by %d, want %d", i+1, trick.Leader, next)
		}
		held := false
		for k, p := range trick.Plays {
			if p.Seat != (next+k)%n {
				t.Fatalf("trick %d is not in order", i+1)
			}
			if p.Seat == trick.Winner {
				held = p.Card != Excuse || i == d.Rules().HandSize()-1
			}
			seen.Add(p.Card)
			count++
		}
		if !held {
			t.Fatalf("trick %d won by the Excuse", i+1)
		}
		next = trick.Winner
	}
	if count != DeckSize || seen != AllCards() {
		t.Fatalf("%d cards accounted for", count)
	}
	sum := 0
	for _, s := range r.Scores {
		sum += s
	}
	perDefender, points := refScore(t, d)
	if sum != 0 || len(r.Scores) != n || r.PerDefender != perDefender || r.Points != points {
		t.Fatalf("scores %v (per defender %d, points %d), reference %d and %d",
			r.Scores, r.PerDefender, r.Points, perDefender, points)
	}
	if n == 4 && r.Points%2 != 0 {
		t.Fatalf("half a point with four players: %d", r.Points)
	}
}

// randomGame prepares the i-th deal of the test and how to play it: at random,
// keeping the Excuse for the end, or with a taker strong enough for a slam.
func randomGame(t *testing.T, i, players int, rng *rand.Rand) (*Deal, policy) {
	switch i % 3 {
	case 0:
		return NewDeal(players, i%players, rng), randomCard
	case 1:
		return NewDeal(players, i%players, rng), lateExcuse
	}
	seat := rng.IntN(players)
	d := strongDeal(players, seat, rng)
	for !d.Over() && d.Phase() == Bidding {
		b := Pass
		if d.Turn() == seat {
			b = Bid(1 + rng.IntN(4))
		}
		wantCode(t, d.Bid(d.Turn(), b), "")
	}
	return d, slammer
}

// noteSituations counts the rare situations met, to be sure they are tested.
func noteSituations(seen map[string]int, d *Deal) {
	note := func(name string, happened bool) {
		if happened {
			seen[name]++
		}
	}
	r, tricks := d.Result(), d.Tricks()
	last := tricks[len(tricks)-1]
	for _, p := range last.Plays {
		if p.Card == Excuse {
			note("excuseLast", true)
			note("excuseWins", last.Winner == p.Seat)
			note("excuseWinsAfterPetit", last.Winner == p.Seat && r.PetitAuBout != 0)
		}
	}
	note("scored", true)
	note("slam", r.Chelem.Made)
	note("petitAuBout", r.PetitAuBout != 0)
	note("poignee", len(r.Poignees) > 0)
	note("trumpDiscard", d.DiscardedTrumps().Len() > 0)
	note("alone", d.Players() == 5 && r.Partner < 0)
}

// TestRandomDeals plays thousands of deals with random legal actions.
func TestRandomDeals(t *testing.T) {
	for players := 3; players <= 5; players++ {
		rng := NewRand(uint64(players))
		seen := map[string]int{}
		for i := range 4500 {
			d, choose := randomGame(t, i, players, rng)
			finish(t, d, rng, choose)
			switch {
			case d.Cancelled():
				seen["petitSec"]++
			case d.AllPassed():
				seen["allPassed"]++
			default:
				checkScored(t, d)
				noteSituations(seen, d)
			}
		}
		t.Logf("%d players: %v", players, seen)
		for _, k := range []string{"petitSec", "allPassed", "scored", "excuseLast", "excuseWins",
			"excuseWinsAfterPetit", "slam", "petitAuBout", "poignee", "trumpDiscard"} {
			if seen[k] == 0 {
				t.Errorf("%d players: situation %s never happened", players, k)
			}
		}
	}
}

// TestKnownDeal follows one full deal computed by hand: a slam announced with
// all the trumps from 4 to 21, Garde, 4 players.
func TestKnownDeal(t *testing.T) {
	d := dealWith(t, 4, 0, "S1 S2 S3 S4 S5 S6",
		"T1 EX", "T4 T5 T6 T7 T8 T9 T10 T11 T12 T13 T14 T15 T16 T17 T18 T19 T20 T21", "T2", "T3")
	taking(t, d, Garde)
	wantCode(t, d.Discard(1, cards("S1 S2 S3 S4 S5 S6"), true), "")
	wantCode(t, d.Play(1, cards("T21")[0], TriplePoignee), "")
	finish(t, d, NewRand(1), lateExcuse)
	r := d.Result()
	// 91 points for 36: 25+55 = 80, doubled 160, +40 handful, +400 slam = 600.
	if r.Points != 182 || len(r.Oudlers) != 3 || r.PerDefender != 600 || !slices.Equal(r.Scores, []int{-600, 1800, -600, -600}) {
		t.Errorf("result %+v", r)
	}
	if r.Poignees[0] != (PoigneeScore{Seat: 1, Level: TriplePoignee, Points: 40}) || !r.Chelem.Made || r.Chelem.Points != 400 {
		t.Errorf("result %+v", r)
	}
	if len(r.Hands) != 4 || len(r.Hands[1]) != 18 || r.Hands[1][0] != TwentyOne || len(r.Dog) != 6 || len(r.Discard) != 6 {
		t.Errorf("revealed cards are wrong: %+v", r)
	}
	if _, err := d.CollectTrick(); err == nil || d.Turn() != -1 {
		t.Error("the deal is over")
	}
}
