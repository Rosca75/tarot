package ai

import "tarot/internal/tarot"

// surelySlam tells whether a hand should win every trick, by counting the tricks
// it could lose. Announcing a slam costs 200 points when it fails, so the count
// is severe: enough high trumps to take all those of the others, and no card
// that can be beaten afterwards.
func surelySlam(hand tarot.CardSet) bool {
	trumps := hand.OfSuit(tarot.Trumps)
	out := 21 - trumps.Len()
	// The others' trumps fall together, one trick at a time. If they are badly
	// split, the longest hand has about half of them.
	rounds := 0
	if out > 0 {
		rounds = (out+1)/2 + 1
	}
	masters := 0
	for r := 21; r > 0 && trumps.Has(tarot.NewCard(tarot.Trumps, r)); r-- {
		masters++
	}
	losing := losers(hand).Len()
	if hand.Has(tarot.Excuse) {
		losing-- // it can replace one losing card, and wins the last trick
	}
	return masters >= rounds && losing <= 0
}

// losers returns the suit cards that are not masters: in each suit, those below
// the first card held by somebody else.
func losers(hand tarot.CardSet) (list tarot.CardSet) {
	for s := tarot.Spades; s <= tarot.Clubs; s++ {
		rest := hand.OfSuit(s)
		for r := tarot.King; r > 0 && rest.Has(tarot.NewCard(s, r)); r-- {
			rest.Remove(tarot.NewCard(s, r))
		}
		list = list.Union(rest)
	}
	return list
}

// slamDiscard throws the losing cards first. ok is false if the hand that
// remains is not good enough to announce a slam.
func slamDiscard(o *tarot.Observation) (pile tarot.CardSet, ok bool) {
	bad := losers(o.Hand).Intersect(o.DiscardChoices)
	good := o.DiscardChoices.Minus(bad)
	for pile.Len() < o.DiscardCount {
		if bad.IsEmpty() {
			pile.Add(good.Pop())
		} else {
			pile.Add(bad.Pop())
		}
	}
	return pile, o.TrumpsToDiscard == 0 && surelySlam(o.Hand.Minus(pile))
}
