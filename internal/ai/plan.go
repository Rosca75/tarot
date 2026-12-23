package ai

import "tarot/internal/tarot"

// This file looks beyond the current trick: who will be left with cards of a
// suit, and is it time to take everybody's trumps?

// longest is roughly the number of cards of a suit in the hand of the opponent
// who has the most.
func (v *view) longest(suit tarot.Suit) float32 {
	return min(float32(v.suitOut[suit]), 1.25*float32(v.suitOut[suit])/float32(v.players-1)+0.5)
}

// spare counts the cards of a suit that are left when nobody else has any.
func (v *view) spare(suit tarot.Suit) float32 {
	return max(0, float32(v.hand.OfSuit(suit).Len())-v.longest(suit))
}

// describeDrawing tells whether taking everybody's trumps is a good plan: am I
// strong enough, and have I something to cash afterwards?
func (v *view) describeDrawing(mine int, f *features) {
	if v.suitOut[tarot.Trumps] == 0 {
		return
	}
	control, _ := v.control()
	f[fLeadTrumpUseful] = 1
	f[fLeadTrumpMore] = max(0, float32(mine)-v.longest(tarot.Trumps)) / 6
	f[fLeadTrumpBoss] = control
	f[fLeadTrumpPlan] = control * v.plan() / 5
}

// control is the share of the rounds needed to take all of their trumps that I
// can win for sure, 1 at most. boss is the lowest trump that nothing beats.
func (v *view) control() (share float32, boss tarot.Card) {
	bosses, boss := 0, tarot.NoCard
	for rest := v.hand.OfSuit(tarot.Trumps); !rest.IsEmpty(); {
		if c := rest.Pop(); v.above(c) == 0 {
			if bosses++; bosses == 1 {
				boss = c
			}
		}
	}
	return min(1, float32(bosses)/v.longest(tarot.Trumps)), boss
}

// plan counts the long cards I could cash once the trumps are gone.
func (v *view) plan() (cards float32) {
	for s := tarot.Spades; s <= tarot.Clubs; s++ {
		cards += v.spare(s)
	}
	return cards
}

// drawTrumps returns the trump that the taker should lead to take the others',
// or NoCard. There are two reasons to do so: catching the Petit when somebody
// else holds it, and cashing a long suit in peace. Learning alone hardly ever
// found this plan, because it only pays over several tricks; comparing it with
// the best other lead in 12,000 deals gave these limits (5 to 20 points better).
func (v *view) drawTrumps() tarot.Card {
	control, boss := v.control()
	if control < 0.3 {
		return tarot.NoCard
	}
	plan := v.plan()
	if v.unseen.Has(tarot.Petit) && (control > 0.6 || plan > 1.5) || control == 1 && plan > 1.5 && v.stage() > 0 {
		return boss
	}
	return tarot.NoCard
}
