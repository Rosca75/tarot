package coach

import (
	"strings"
	"testing"

	"tarot/internal/ai"
	"tarot/internal/tarot"
)

// set turns "S1 T5 EX" into a set of cards. It panics on a typo.
func set(names string) tarot.CardSet {
	var s tarot.CardSet
	for _, name := range strings.Fields(names) {
		c, err := tarot.ParseCard(name)
		if err != nil {
			panic(err)
		}
		s.Add(c)
	}
	return s
}

// one reads a single card.
func one(name string) tarot.Card { return set(name).Lowest() }

func check(t testing.TB, err error) {
	t.Helper()
	if err != nil {
		t.Fatal(err)
	}
}

// act makes the player whose turn it is do what the coach would call an Action, and
// carries it out.
func act(t testing.TB, d *tarot.Deal, p ai.Player, o tarot.Observation) Action {
	t.Helper()
	a, seat := Action{Kind: kindOf(&o)}, d.Turn()
	switch a.Kind {
	case kindBid:
		a.Bid = p.Bid(o)
	case kindCall:
		a.Card = p.Call(o)
	case kindDiscard:
		a.Cards, a.Chelem = p.Discard(o)
	case kindAnnounce:
		a.Chelem = p.Announce(o)
	case kindPlay:
		a.Card, _ = p.Play(o)
	}
	apply(t, d, seat, a)
	return a
}

// apply carries out an action.
func apply(t testing.TB, d *tarot.Deal, seat int, a Action) {
	t.Helper()
	switch a.Kind {
	case kindBid:
		check(t, d.Bid(seat, a.Bid))
	case kindCall:
		check(t, d.Call(seat, a.Card))
	case kindDiscard:
		check(t, d.Discard(seat, a.Cards, a.Chelem))
	case kindAnnounce:
		check(t, d.Announce(seat, a.Chelem))
	case kindPlay:
		check(t, d.Play(seat, a.Card, tarot.NoPoignee))
	}
}

// anyAction draws a legal action at random.
func anyAction(o *tarot.Observation, seed uint64) Action {
	rng, a := tarot.NewRand(seed), Action{Kind: kindOf(o)}
	switch a.Kind {
	case kindBid:
		a.Bid = o.LegalBids[rng.IntN(len(o.LegalBids))]
	case kindCall:
		a.Card = o.Callable[rng.IntN(len(o.Callable))]
	case kindDiscard:
		trumps := o.DiscardChoices.OfSuit(tarot.Trumps)
		others := o.DiscardChoices.Minus(trumps)
		for len(a.Cards) < o.TrumpsToDiscard {
			a.Cards = append(a.Cards, trumps.Pop())
		}
		for len(a.Cards) < o.DiscardCount {
			c := others.Nth(rng.IntN(others.Len()))
			others.Remove(c)
			a.Cards = append(a.Cards, c)
		}
		a.Chelem = rng.IntN(4) == 0
	case kindAnnounce:
		a.Chelem = rng.IntN(2) == 0
	case kindPlay:
		a.Card = o.LegalCards.Nth(rng.IntN(o.LegalCards.Len()))
	}
	return a
}
