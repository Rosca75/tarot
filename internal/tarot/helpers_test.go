package tarot

import (
	"errors"
	"math/rand/v2"
	"strings"
	"testing"
)

// cards turns "S1 T5 EX" into a list of cards. It panics on a typo.
func cards(names string) []Card {
	var list []Card
	for _, name := range strings.Fields(names) {
		c, err := ParseCard(name)
		if err != nil {
			panic(err)
		}
		list = append(list, c)
	}
	return list
}

// set does the same for a CardSet.
func set(names string) CardSet { return SetOf(cards(names)...) }

// plays turns "0:S1 1:T5" into the cards of a trick.
func plays(text string) []Play {
	var list []Play
	for _, f := range strings.Fields(text) {
		list = append(list, Play{Seat: int(f[0] - '0'), Card: cards(f[2:])[0]})
	}
	return list
}

// wantCode checks that err is a RuleError with this code ("" for no error).
func wantCode(t *testing.T, err error, code string) {
	t.Helper()
	var re *RuleError
	switch {
	case code == "" && err != nil:
		t.Fatalf("unexpected error %v", err)
	case code != "" && (!errors.As(err, &re) || re.Code != code):
		t.Fatalf("got error %v, want code %s", err, code)
	}
}

// dealWith builds a deal where seats get at least the cards named; the missing
// cards are filled with the lowest free ones, seat by seat, then the dog.
func dealWith(t *testing.T, players, dealer int, dog string, hands ...string) *Deal {
	t.Helper()
	r := Rules{Players: players}
	free := AllCards().Minus(set(dog))
	for _, h := range hands {
		free = free.Minus(set(h))
	}
	full := make([][]Card, players)
	for s := range full {
		if s < len(hands) {
			full[s] = cards(hands[s])
		}
		for len(full[s]) < r.HandSize() {
			full[s] = append(full[s], free.Pop())
		}
	}
	dogCards := cards(dog)
	for len(dogCards) < r.DogSize() {
		dogCards = append(dogCards, free.Pop())
	}
	d, err := NewDealFrom(players, dealer, full, dogCards)
	if err != nil {
		t.Fatal(err)
	}
	return d
}

// policy chooses one card among the legal ones.
type policy func(d *Deal, legal []Card, rng *rand.Rand) Card

func randomCard(_ *Deal, legal []Card, rng *rand.Rand) Card { return legal[rng.IntN(len(legal))] }

// lateExcuse keeps the Excuse and the Petit as long as possible, so that the
// last-trick rules are exercised often.
func lateExcuse(d *Deal, legal []Card, rng *rand.Rand) Card {
	rest := SetOf(legal...)
	rest.Remove(Excuse)
	if !rest.IsEmpty() {
		if rest.Len() > 1 {
			rest.Remove(Petit)
		}
		return rest.Nth(rng.IntN(rest.Len()))
	}
	return Excuse
}

// slammer makes the attack win everything: it plays high and the defence low,
// everybody keeping the Excuse for the end.
func slammer(d *Deal, legal []Card, rng *rand.Rand) Card {
	rest := SetOf(legal...)
	rest.Remove(Excuse)
	switch {
	case rest.IsEmpty():
		return Excuse
	case attackOf(d.taker, d.partner).has(d.turn):
		if rest.Len() > 1 {
			rest.Remove(Petit) // kept for the end as well
		}
		return rest.Highest()
	}
	return rest.Lowest()
}

// step performs one random legal action. The deal must not be over.
func step(t testing.TB, d *Deal, rng *rand.Rand, choose policy) {
	t.Helper()
	var err error
	seat := d.Turn()
	switch d.Phase() {
	case Bidding:
		legal := d.LegalBids()
		err = d.Bid(seat, legal[rng.IntN(len(legal))])
	case Calling:
		c := d.CallableCards()
		err = d.Call(seat, c[rng.IntN(len(c))])
	case Discarding:
		err = d.Discard(seat, randomDiscard(d, rng), rng.IntN(8) == 0)
	case Announcing:
		err = d.Announce(seat, rng.IntN(8) == 0)
	case Playing:
		legal := d.LegalCards()
		if len(legal) == 0 {
			t.Fatal("dead end: no legal card")
		}
		p := NoPoignee
		if av := d.AvailablePoignees(seat); len(av) > 0 {
			p = av[rng.IntN(len(av))]
		}
		err = d.Play(seat, choose(d, legal, rng), p)
	case TrickDone:
		_, err = d.CollectTrick()
	default:
		t.Fatalf("no action in phase %s", d.Phase())
	}
	if err != nil {
		t.Fatalf("phase %s: %v", d.Phase(), err)
	}
}

// randomDiscard draws a legal discard.
func randomDiscard(d *Deal, rng *rand.Rand) []Card {
	choices := d.DiscardChoices()
	rng.Shuffle(len(choices), func(i, j int) { choices[i], choices[j] = choices[j], choices[i] })
	var picked, trumps []Card
	for _, c := range choices {
		if c.IsTrump() {
			trumps = append(trumps, c)
		} else {
			picked = append(picked, c)
		}
	}
	return append(picked, trumps...)[:d.Rules().DogSize()]
}

// finish plays random actions until the deal is over.
func finish(t testing.TB, d *Deal, rng *rand.Rand, choose policy) {
	for !d.Over() {
		step(t, d, rng, choose)
	}
}

// strongDeal gives a seat the best cards, so that slams happen.
func strongDeal(players, seat int, rng *rand.Rand) *Deal {
	r := Rules{Players: players}
	hand := cards("T21 T20 T19 T18 T17 T16 T15 T14 T13 T12 T11 S14 H14 D14 C14 " +
		"T10 T9 T8 T7 T6 T5 T4 S13 H13")[:r.HandSize()]
	// Half of the time the strong hand also gets the Petit or the Excuse.
	swap := []Card{Petit, Excuse}
	for i, c := range swap {
		if rng.IntN(2) == 0 {
			hand[len(hand)-1-i] = c
		}
	}
	rest := AllCards().Minus(SetOf(hand...)).Cards()
	rng.Shuffle(len(rest), func(i, j int) { rest[i], rest[j] = rest[j], rest[i] })
	hands := make([][]Card, players)
	for s := range hands {
		if s == seat {
			hands[s] = hand
			continue
		}
		hands[s], rest = rest[:r.HandSize()], rest[r.HandSize():]
	}
	d, err := NewDealFrom(players, rng.IntN(players), hands, rest)
	if err != nil {
		panic(err)
	}
	return d
}
