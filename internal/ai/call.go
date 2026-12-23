package ai

import "tarot/internal/tarot"

// What matters about a card that can be called (five players).
const (
	cOwn    = iota // the taker holds it: they will play alone
	cVoid          // they have no card of that suit
	cLength        // number of cards they have in that suit
	cLong          // cards beyond the third
	cQueen         // they hold the card just below it
	cKnight        // the one below that
	callFeatures
)

// callWeights is learnt like the rest, in points of the final score.
type callWeights [callFeatures]float64

// describeCall fills the features of a card that could be called.
func describeCall(hand tarot.CardSet, c tarot.Card) (f callWeights) {
	suit := hand.OfSuit(c.Suit())
	n := suit.Len()
	f[cOwn] = float64(bit(hand.Has(c)))
	f[cVoid] = float64(bit(n == 0))
	f[cLength], f[cLong] = float64(n), float64(max(0, n-3))
	f[cQueen] = float64(bit(suit.Has(c - 1)))
	f[cKnight] = float64(bit(suit.Has(c - 2)))
	return f
}

// callFrom chooses the card to call among those allowed.
func callFrom(hand, allowed tarot.CardSet) tarot.Card {
	best, top := tarot.NoCard, 0.0
	for rest := allowed; !rest.IsEmpty(); {
		c := rest.Pop()
		value := 0.0
		for i, x := range describeCall(hand, c) {
			value += x * learnt.Call[i]
		}
		if best == tarot.NoCard || value > top {
			best, top = c, value
		}
	}
	return best
}
