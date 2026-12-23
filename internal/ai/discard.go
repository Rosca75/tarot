package ai

import "tarot/internal/tarot"

// suitPlan is the best way to take k cards out of one suit: what is thrown, and
// how much that is worth.
type suitPlan struct {
	out   tarot.CardSet
	value float64
	ok    bool
}

// maxDiscard is the size of the largest discard.
const maxDiscard = 6

// bestDiscard chooses what to put aside after taking the dog. The value of a
// hand is a sum over the suits, so the best cards to remove from each suit are
// found separately, for 0 to 6 cards, and then combined. avoid lets the caller
// forbid some cards (it is ignored if there are not enough others).
func bestDiscard(o *tarot.Observation, w *handWeights, avoid tarot.CardSet) tarot.CardSet {
	choices, forced := o.DiscardChoices, tarot.CardSet{}
	need := o.DiscardCount
	if o.TrumpsToDiscard > 0 {
		// Rare: every ordinary card goes, and the lowest trumps with them.
		forced = choices.Minus(tarot.SuitCards(tarot.Trumps))
		for trumps := choices.OfSuit(tarot.Trumps); forced.Len() < need; {
			forced.Add(trumps.Pop())
		}
		return forced
	}
	if left := choices.Minus(avoid); left.Len() >= need {
		choices = left
	}
	trumps := o.Hand.OfSuit(tarot.Trumps).Len()
	best := [maxDiscard + 1]suitPlan{{ok: true}}
	for s := tarot.Spades; s <= tarot.Clubs; s++ {
		plans := planSuit(o.Hand.OfSuit(s), choices.OfSuit(s), trumps, need, w)
		best = combine(&best, &plans, need)
	}
	return best[need].out
}

// combine merges the plans of one more suit into the best plans so far.
func combine(a, b *[maxDiscard + 1]suitPlan, need int) (merged [maxDiscard + 1]suitPlan) {
	for i := 0; i <= need; i++ {
		for j := 0; i+j <= need; j++ {
			if !a[i].ok || !b[j].ok {
				continue
			}
			value := a[i].value + b[j].value
			if m := &merged[i+j]; !m.ok || value > m.value {
				*m = suitPlan{a[i].out.Union(b[j].out), value, true}
			}
		}
	}
	return merged
}

// planSuit finds, for each number of cards, the best ones to throw in a suit. It
// only looks at court cards one by one: small cards are thrown from the lowest.
func planSuit(held, choices tarot.CardSet, trumps, need int, w *handWeights) (plans [maxDiscard + 1]suitPlan) {
	var courts []tarot.Card
	small := tarot.CardSet{}
	for rest := choices; !rest.IsEmpty(); {
		if c := rest.Pop(); c.Rank() >= tarot.Jack {
			courts = append(courts, c)
		} else {
			small.Add(c)
		}
	}
	for mask := range 1 << len(courts) { // every group of court cards
		out := tarot.CardSet{}
		for i, c := range courts {
			if mask>>i&1 == 1 {
				out.Add(c)
			}
		}
		for rest := small; out.Len() <= need; out.Add(rest.Pop()) {
			var f handWeights
			describeSuit(held.Minus(out), trumps, &f)
			// The points put aside are won for sure.
			value := w.value(&f) + float64(out.Points())
			if p := &plans[out.Len()]; !p.ok || value > p.value {
				*p = suitPlan{out, value, true}
			}
			if rest.IsEmpty() {
				break
			}
		}
	}
	return plans
}
