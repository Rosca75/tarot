package ai

import (
	"math/rand/v2"

	"tarot/internal/tarot"
)

// beginner is level 1: somebody who learnt the rules last week. They like to win
// tricks and to play their big cards, rarely think of trumps, remember nothing,
// and bid by counting the good cards, on a whim. Every choice has a simple
// reason, so the beginner is weak but never absurd.
type beginner struct{ rng *rand.Rand }

// chance is true with the given probability.
func (b *beginner) chance(p float64) bool { return b.rng.Float64() < p }

// Bid counts one for each pretty card and compares with what is usual.
func (b *beginner) Bid(o tarot.Observation) tarot.Bid {
	trumps := o.Hand.OfSuit(tarot.Trumps).Len()
	oudlers := o.Hand.Intersect(tarot.SetOf(tarot.Petit, tarot.TwentyOne, tarot.Excuse)).Len()
	count := float64(trumps-21/o.Players) + 1.5*float64(oudlers)
	count += float64(o.Hand.Intersect(fourOf(tarot.King)).Len()) + 0.5*float64(o.Hand.Intersect(fourOf(tarot.Queen)).Len())
	count += b.rng.NormFloat64()
	enough := [3]float64{3.7, 4.5, 3.3}[o.Players-3]
	bid := tarot.Pass
	switch {
	case count > enough+2.5:
		bid = tarot.Garde
	case count+shyTable*float64(quiet(&o)) > enough:
		bid = tarot.Petite
	}
	for _, e := range o.Bids {
		if e.Bid >= bid {
			return tarot.Pass
		}
	}
	return bid
}

// shyTable is how much bolder a beginner gets each time somebody passes before
// them. It also keeps the game going: nobody likes a deal thrown away.
const shyTable = 0.7

// Call takes a king they do not have, any of them.
func (b *beginner) Call(o tarot.Observation) tarot.Card {
	wanted := tarot.SetOf(o.Callable...).Minus(o.Hand)
	if wanted.IsEmpty() {
		return o.Callable[0]
	}
	return wanted.Nth(b.rng.IntN(wanted.Len()))
}

// Discard throws the smallest cards. A beginner often forgets that the points of
// the discard count, and that an empty suit is an advantage.
func (b *beginner) Discard(o tarot.Observation) ([]tarot.Card, bool) {
	var pile tarot.CardSet
	if o.TrumpsToDiscard > 0 {
		pile = bestDiscard(&o, &learnt.Keep[o.Players-3], tarot.CardSet{})
	}
	for pile.Len() < o.DiscardCount {
		best, top := tarot.NoCard, -100.0
		for rest := o.DiscardChoices.Minus(pile); !rest.IsEmpty(); {
			c := rest.Pop()
			length := o.Hand.OfSuit(c.Suit()).Len()
			value := -float64(c.Rank()) - float64(length) + b.rng.NormFloat64()*3
			if value > top {
				best, top = c, value
			}
		}
		pile.Add(best)
	}
	return pile.Cards(), false
}

// Announce: a beginner does not dream of a slam.
func (b *beginner) Announce(o tarot.Observation) bool { return false }

// Play follows the first impression, trick after trick.
func (b *beginner) Play(o tarot.Observation) (tarot.Card, tarot.Poignee) {
	handful := tarot.NoPoignee
	if len(o.AvailablePoignees) > 0 && b.chance(0.5) { // often forgotten
		handful = o.AvailablePoignees[0]
	}
	legal := o.LegalCards
	if legal.Len() == 1 {
		return legal.Lowest(), handful
	}
	if legal.Has(tarot.Excuse) {
		// The Excuse is a joker for bad moments, or simply played on a whim.
		if len(o.Tricks) >= o.Rules().HandSize()-3 || b.chance(0.12) {
			return tarot.Excuse, handful
		}
		legal.Remove(tarot.Excuse)
	}
	t := readTable(o.Trick.Plays)
	switch {
	case t.led == tarot.ExcuseSuit:
		return b.lead(&o, legal), handful
	case legal.Contains(legal.OfSuit(tarot.Trumps)) && !legal.OfSuit(tarot.Trumps).IsEmpty():
		return b.trump(&o, legal, &t), handful
	}
	return b.follow(&o, legal, &t), handful
}

// lead opens with a king if there is one, otherwise with any suit.
func (b *beginner) lead(o *tarot.Observation, legal tarot.CardSet) tarot.Card {
	if kings := legal.Intersect(fourOf(tarot.King)); !kings.IsEmpty() && b.chance(0.6) {
		return kings.Nth(b.rng.IntN(kings.Len()))
	}
	suits := legal.Minus(tarot.SuitCards(tarot.Trumps))
	if suits.IsEmpty() || b.chance(0.08) && !legal.OfSuit(tarot.Trumps).IsEmpty() {
		return b.anyOf(legal.OfSuit(tarot.Trumps))
	}
	suit := suits.OfSuit(suits.Nth(b.rng.IntN(suits.Len())).Suit())
	if b.chance(0.25) {
		return suit.Highest()
	}
	return suit.Lowest()
}

// trump plays any trump that will do; a beginner forgets that the Petit is
// precious, but does not throw it under a higher trump if there is a choice.
// An opponent's Petit on the table wakes them up: they usually jump on it.
func (b *beginner) trump(o *tarot.Observation, legal tarot.CardSet, t *table) tarot.Card {
	trumps := legal.OfSuit(tarot.Trumps)
	if t.petit >= 0 && (t.petit == o.Taker) != (o.Seat == o.Taker || o.IAmPartner) && trumps.Highest().Rank() > t.highest && b.chance(0.8) {
		if len(o.Trick.Plays) == o.Players-1 {
			return trumps.Lowest() // the last to play has already won
		}
		return trumps.Highest()
	}
	if trumps.Lowest().Rank() < t.highest && trumps.Len() > 1 {
		trumps.Remove(tarot.Petit)
	}
	if b.chance(0.3) {
		return b.anyOf(trumps)
	}
	return trumps.Lowest()
}

// follow tries to win the trick with the highest card, and otherwise gets rid of
// a small one. Giving points to a partner does not always come to mind.
func (b *beginner) follow(o *tarot.Observation, legal tarot.CardSet, t *table) tarot.Card {
	high, low := b.smallest(legal, true), b.smallest(legal, false)
	switch {
	case beats(high, t.best) && b.chance(0.75):
		return high
	case (t.winner == o.Taker) == (o.Seat == o.Taker || o.IAmPartner) && b.chance(0.4):
		return high
	}
	return low
}

// anyOf returns a random card.
func (b *beginner) anyOf(cards tarot.CardSet) tarot.Card { return cards.Nth(b.rng.IntN(cards.Len())) }

// smallest returns the card with the lowest rank, or the highest if top is true.
func (b *beginner) smallest(cards tarot.CardSet, top bool) tarot.Card {
	best := cards.Lowest()
	for rest := cards; !rest.IsEmpty(); {
		if c := rest.Pop(); (c.Rank() > best.Rank()) == top && c.Rank() != best.Rank() {
			best = c
		}
	}
	return best
}
