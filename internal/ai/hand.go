package ai

import (
	"math"

	"tarot/internal/tarot"
)

// What makes a hand good for the taker. The value of a hand is a sum of these
// features times weights learnt from simulated deals: it predicts by how many
// half-points the contract will be made (positive) or lost (negative).
const (
	hBase       = iota // always 1
	hTrumps            // number of trumps
	hTrumpsLong        // trumps beyond two more than an equal share
	hTwentyOne         // the three oudlers
	hExcuse            //
	hPetit             //
	hPetitGuard        // the Petit, times the number of other trumps
	hTwenty            // trumps 19 and 20
	hHigh              // trumps 15 to 18
	hMiddle            // trumps 10 to 14
	hKing              // kings
	hQueen             // queens
	hKnight            // knights
	hJack              // jacks
	hMarriage          // king and queen of the same suit
	hSequence          // king, queen and knight of the same suit
	hLoneQueen         // queen with at most one other card and no king
	hVoid              // suits I do not have
	hSingle            // suits with one card, not the king
	hDouble            // suits with two cards
	hLong              // cards beyond the fourth in a suit
	hVoidTrumps        // voids and singletons, times the number of trumps
	hLongTrumps        // long suits, times the number of trumps
	handFeatures
)

// handWeights is a weight for each of these features.
type handWeights [handFeatures]float64

// describeHand fills the features of a hand.
func describeHand(hand tarot.CardSet, players int, f *handWeights) {
	*f = handWeights{hBase: 1}
	trumps := hand.OfSuit(tarot.Trumps)
	n := trumps.Len()
	fair := 21 / players
	f[hTrumps], f[hTrumpsLong] = float64(n), float64(max(0, n-fair-2))
	f[hTwentyOne] = float64(bit(trumps.Has(tarot.TwentyOne)))
	f[hExcuse] = float64(bit(hand.Has(tarot.Excuse)))
	if trumps.Has(tarot.Petit) {
		f[hPetit], f[hPetitGuard] = 1, float64(n-1)
	}
	over := func(rank int) int { return trumps.Intersect(tarot.TrumpsAbove(rank)).Len() }
	f[hTwenty] = float64(over(18) - over(20))
	f[hHigh], f[hMiddle] = float64(over(14)-over(18)), float64(over(9)-over(14))
	for s := tarot.Spades; s <= tarot.Clubs; s++ {
		describeSuit(hand.OfSuit(s), n, f)
	}
}

// describeSuit adds the features of the cards held in one suit.
func describeSuit(cards tarot.CardSet, trumps int, f *handWeights) {
	n := cards.Len()
	switch n {
	case 0:
		f[hVoid]++
		f[hVoidTrumps] += float64(trumps) / 5
		return
	case 1:
		f[hVoidTrumps] += float64(trumps) / 10
	case 2:
		f[hDouble]++
	}
	first := cards.Lowest()
	king := first - first%14 + tarot.King - 1
	hasKing, hasQueen, hasKnight := cards.Has(king), cards.Has(king-1), cards.Has(king-2)
	f[hKing] += float64(bit(hasKing))
	f[hQueen] += float64(bit(hasQueen))
	f[hKnight] += float64(bit(hasKnight))
	f[hJack] += float64(bit(cards.Has(king - 3)))
	f[hSingle] += float64(bit(n == 1 && !hasKing))
	f[hMarriage] += float64(bit(hasKing && hasQueen))
	f[hSequence] += float64(bit(hasKing && hasQueen && hasKnight))
	f[hLoneQueen] += float64(bit(hasQueen && !hasKing && n <= 2))
	if long := n - 4; long > 0 {
		f[hLong] += float64(long)
		f[hLongTrumps] += float64(long*trumps) / 10
	}
}

// value adds up the features with their weights.
func (w *handWeights) value(f *handWeights) float64 {
	sum := 0.0
	for i := range f {
		sum += f[i] * w[i]
	}
	return sum
}

// valueOf is the value of a hand, in half-points around the target.
func (w *handWeights) valueOf(hand tarot.CardSet, players int) float64 {
	var f handWeights
	describeHand(hand, players, &f)
	return w.value(&f)
}

// chanceAbove is the probability that a prediction x standard deviations above
// the target ends above it (the usual bell curve).
func chanceAbove(x float64) float64 { return 0.5 * math.Erfc(-x/math.Sqrt2) }
