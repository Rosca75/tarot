package tarot

import (
	"encoding/json"
	"math/rand/v2"
	"slices"
	"strings"
	"testing"
)

// refSorted joins a list in a canonical order, to compare it.
func refSorted(list []string) string {
	list = slices.Clone(list)
	slices.Sort(list)
	return strings.Join(list, " ")
}

func refNames(list []Card) string {
	names := make([]string, len(list))
	for i, c := range list {
		names[i] = c.String()
	}
	return refSorted(names)
}

var refAll, refNumber = refDeck(), refNumbers()

func refNumbers() map[string]Card {
	numbers := map[string]Card{}
	for i, name := range refDeck() {
		numbers[name] = Card(i)
	}
	return numbers
}

// refCard reads a name without going through the engine's parser.
func refCard(name string) Card { return refNumber[name] }

func refCards(names []string) []Card {
	out := make([]Card, len(names))
	for i, n := range names {
		out[i] = refCard(n)
	}
	return out
}

func refWithout(list []string, drop ...string) []string {
	return refFilter(list, func(c string) bool { return !slices.Contains(drop, c) })
}

// refRun plays one deal on the engine and on the reference together.
type refRun struct {
	t     *testing.T
	d     *Deal
	g     *refGame
	rng   *rand.Rand
	style int // how cards are chosen, see choose
	rich  int // seat with the very strong hand, or -1
	seen  map[string]int

	sim    *Sim // nil until play starts it
	simWon int  // what its last Play returned
}

func (r *refRun) same(what string, got, want any) {
	r.t.Helper()
	if got != want {
		save, _ := json.Marshal(r.d)
		r.t.Fatalf("%s: engine %v, reference %v\n%s", what, got, want, save)
	}
}

func (r *refRun) refused(what string, err error) {
	r.t.Helper()
	if err == nil {
		r.t.Fatalf("%s: accepted by the engine, forbidden by the reference", what)
	}
}

func (r *refRun) accepted(what string, err error) {
	r.t.Helper()
	if err != nil {
		save, _ := json.Marshal(r.d)
		r.t.Fatalf("%s: refused by the engine (%v), allowed by the reference\n%s", what, err, save)
	}
}

// newRefRun deals. Half of the time one player gets a very strong hand, so that
// slams, handfuls, trump discards and calls of queens really happen.
func newRefRun(t *testing.T, n int, rng *rand.Rand, seen map[string]int) *refRun {
	deck := refDeck()
	rng.Shuffle(len(deck), func(i, j int) { deck[i], deck[j] = deck[j], deck[i] })
	rich := rng.IntN(2) == 0
	if rich {
		luck, floor := rng.IntN(4), rng.IntN(21) // 0, 0: every good card in the same hand
		var strong, other []string
		for _, c := range deck {
			good := refValue(c) > 7 || refSuit(c) == "T" && refRank(c) >= floor || refValue(c) > 5 && floor > 5
			if good && rng.IntN(20) >= 2*luck {
				strong = append(strong, c)
			} else {
				other = append(other, c)
			}
		}
		deck = slices.Concat(strong, other)
	}
	g := &refGame{n: n, dealer: rng.IntN(n), taker: -1, partner: -1}
	size, first := g.handSize(), rng.IntN(n)
	g.dealt = make([][]string, n)
	for i := range n {
		g.dealt[(first+i)%n] = deck[i*size : (i+1)*size]
	}
	g.dog = deck[n*size:]
	g.hands = slices.Clone(g.dealt)
	in := make([][]Card, n)
	for i := range in {
		in[i] = refCards(g.dealt[i])
	}
	d, err := NewDealFrom(n, g.dealer, in, refCards(g.dog))
	if err != nil {
		t.Fatal(err)
	}
	r := &refRun{t: t, d: d, g: g, rng: rng, style: rng.IntN(4), rich: -1, seen: seen}
	if rich {
		r.rich, r.style = first, max(r.style, rng.IntN(4))
	}
	return r
}

// bidding returns false if the deal stops there.
func (r *refRun) bidding() bool {
	d, g := r.d, r.g
	petitSec := slices.ContainsFunc(g.dealt, func(h []string) bool {
		return refSorted(refFilter(h, func(c string) bool { return refSuit(c) == "T" || c == "EX" })) == "T1"
	})
	r.same("petit sec", d.Cancelled(), petitSec)
	if petitSec {
		r.seen["petit sec"]++
		r.same("turn", d.Turn(), -1)
		return false
	}
	best := 0
	for i := 1; i <= g.n && best < 4; i++ {
		seat := (g.dealer + i) % g.n
		r.same("bidder", d.Turn(), seat)
		var legal []int
		for b := range 5 {
			if b == 0 || b > best {
				legal = append(legal, b)
			} else {
				r.refused("bid", d.Bid(seat, Bid(b)))
			}
		}
		r.same("legal bids", len(d.LegalBids()), len(legal))
		b := legal[r.rng.IntN(len(legal))]
		if r.rng.IntN(3) == 0 || r.rich >= 0 && seat != r.rich && r.rng.IntN(5) > 0 {
			b = 0
		}
		r.accepted("bid", d.Bid(seat, Bid(b)))
		g.bids = append(g.bids, b)
		if b > best {
			best, g.taker = b, seat
		}
	}
	g.bid = best
	r.same("all passed", d.AllPassed(), best == 0)
	r.same("taker", d.Taker(), g.taker)
	r.same("contract", int(d.Contract()), best)
	return best > 0
}

func (r *refRun) call() {
	d, g := r.d, r.g
	if g.n != 5 {
		return
	}
	r.same("phase", d.Phase(), Calling)
	var may []string
	for rank := 14; rank > 10; rank-- {
		all := []string{"S", "H", "D", "C"}
		own := 0
		for i := range all {
			all[i] += []string{"11", "12", "13", "14"}[rank-11]
			if slices.Contains(g.hands[g.taker], all[i]) {
				own++
			}
		}
		if may = all; own < 4 {
			break
		}
		r.seen["called lower than a king"]++
	}
	r.same("callable", refNames(d.CallableCards()), refSorted(may))
	for _, c := range refWithout(refAll, may...) {
		r.refused("call "+c, d.Call(g.taker, refCard(c)))
	}
	g.called = may[r.rng.IntN(4)]
	r.accepted("call", d.Call(g.taker, refCard(g.called)))
	g.partner = slices.IndexFunc(g.dealt, func(h []string) bool { return slices.Contains(h, g.called) })
	if g.partner == g.taker {
		g.partner = -1
	}
	if g.partner < 0 {
		r.seen["taker alone"]++
	}
	r.same("partner", d.Partner(), g.partner)
}

func (r *refRun) discard() {
	d, g := r.d, r.g
	g.slam = r.rng.IntN(4) == 0
	if g.bid >= 3 {
		r.same("phase", d.Phase(), Announcing)
		r.refused("discard", d.Discard(g.taker, refCards(g.dog), false))
		r.accepted("announce", d.Announce(g.taker, g.slam))
		return
	}
	r.same("phase", d.Phase(), Discarding)
	hand := slices.Concat(g.hands[g.taker], g.dog)
	plain := refFilter(hand, func(c string) bool { return refSuit(c) != "T" && c != "EX" && refRank(c) != 14 })
	trumps := refFilter(hand, func(c string) bool { return refSuit(c) == "T" && !refOudler(c) })
	need := max(0, len(g.dog)-len(plain))
	choices := plain
	if need > 0 {
		choices = slices.Concat(plain, trumps)
		r.seen["trump discard"]++
	}
	r.same("discard choices", refNames(d.DiscardChoices()), refSorted(choices))
	pick := func(from []string, n int) []string {
		from = slices.Clone(from)
		r.rng.Shuffle(len(from), func(i, j int) { from[i], from[j] = from[j], from[i] })
		return from[:n]
	}
	// Random selections: accepted exactly when the document allows them.
	for range 5 {
		try := pick(hand, len(g.dog))
		used := len(refFilter(try, func(c string) bool { return refSuit(c) == "T" }))
		if used != need || slices.ContainsFunc(try, func(c string) bool { return refOudler(c) || refSuit(c) != "T" && refRank(c) == 14 }) {
			r.refused("discard "+refSorted(try), d.Discard(g.taker, refCards(try), false))
		}
	}
	g.discard = slices.Concat(pick(plain, len(g.dog)-need), pick(trumps, need))
	r.accepted("discard "+refSorted(g.discard), d.Discard(g.taker, refCards(g.discard), g.slam))
	g.hands[g.taker] = refWithout(hand, g.discard...)
}

// handful checks what can be declared and declares it, most of the time.
func (r *refRun) handful(seat int) Poignee {
	d, g := r.d, r.g
	trumps := refOfSuit(g.hands[seat], "T")
	n := len(trumps)
	if slices.Contains(g.hands[seat], "EX") {
		n++
	}
	need := map[int][]int{3: {13, 15, 18}, 4: {10, 13, 15}, 5: {8, 10, 13}}[g.n]
	may := 0
	for i, size := range need {
		if n >= size && len(g.tricks) == 0 {
			may = i + 1
		}
	}
	names := []Poignee{"", "simple", "double", "triple"}
	got := d.AvailablePoignees(seat)
	r.same("handfuls", len(got), may)
	for i, p := range got {
		r.same("handful", p, names[i+1])
	}
	for _, p := range names[may+1:] {
		r.refused("handful", d.Play(seat, refCard(g.hands[seat][0]), p))
	}
	if may == 0 || r.rng.IntN(5) == 0 {
		return ""
	}
	level := 1 + r.rng.IntN(may)
	g.poignees, g.shownBy = append(g.poignees, level), append(g.shownBy, seat)
	r.seen["handful "+string(names[level])]++
	return names[level]
}

// handfulShown checks the cards laid down for the last handful.
func (r *refRun) handfulShown(hand []string) {
	shown := r.d.ShownPoignees()
	last := shown[len(shown)-1]
	size := map[int][]int{3: {13, 15, 18}, 4: {10, 13, 15}, 5: {8, 10, 13}}[r.g.n][r.g.poignees[len(shown)-1]-1]
	r.same("cards of the handful", SetOf(last.Cards...).Len(), size)
	r.same("list of the handful", len(last.Cards), size)
	for _, c := range last.Cards {
		name := c.String()
		r.same("shown card held", slices.Contains(hand, name), true)
		if name == "EX" {
			r.seen["handful with the Excuse"]++
			r.same("trumps with the Excuse", len(refOfSuit(hand, "T")), size-1)
		} else {
			r.same("shown card", refSuit(name), "T")
		}
	}
}
