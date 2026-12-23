package game

import (
	"log"
	"slices"

	"tarot/internal/coach"
	"tarot/internal/tarot"
)

// noHint is the answer when there is nothing to advise.
func noHint() coach.Hint { return tidyHint(coach.Hint{Kind: AwaitNone}) }

// tidyHint replaces nil lists by empty ones, which are easier to use in JS.
func tidyHint(h coach.Hint) coach.Hint {
	if h.Cards == nil {
		h.Cards = []tarot.Card{}
	}
	if h.Reasons == nil {
		h.Reasons = []coach.Reason{}
	}
	return h
}

// Hint asks the coach what it would do. It changes nothing, and asking twice
// gives the same answer.
func (m *Match) Hint() coach.Hint {
	kind := m.Awaiting()
	switch kind {
	case AwaitNone, AwaitNextDeal, AwaitGameOver:
		return noHint()
	}
	o := m.deal.Observe(Human)
	var h coach.Hint
	err := protect(func() {
		h = m.newCoach(m.rng(streamCoach, m.version)).Suggest(m.deal.Observe(Human))
	})
	if err != nil || !legalHint(kind, o, h) {
		log.Printf("[game] coach hint %q unusable (%v); using the first legal action", h.Kind, err)
		return m.fallbackHint(kind)
	}
	return tidyHint(h)
}

// legalHint tells whether the advice can actually be followed.
func legalHint(kind string, o tarot.Observation, h coach.Hint) bool {
	if h.Kind != kind {
		return false
	}
	switch kind {
	case AwaitBid:
		return h.Bid != nil && slices.Contains(o.LegalBids, *h.Bid)
	case AwaitCall:
		return h.Card != nil && slices.Contains(o.Callable, *h.Card)
	case AwaitDiscard:
		set := tarot.SetOf(h.Cards...)
		return len(h.Cards) == o.DiscardCount && set.Len() == o.DiscardCount &&
			o.DiscardChoices.Contains(set) && set.OfSuit(tarot.Trumps).Len() == o.TrumpsToDiscard
	case AwaitPlay:
		return h.Card != nil && o.LegalCards.Has(*h.Card)
	}
	return true
}

// fallbackHint advises the first legal action, without explanation.
func (m *Match) fallbackHint(kind string) coach.Hint {
	h := coach.Hint{Kind: kind}
	switch kind {
	case AwaitBid:
		h.Bid = ptr(tarot.Pass)
	case AwaitCall:
		h.Card = ptr(m.deal.CallableCards()[0])
	case AwaitDiscard:
		h.Cards = firstDiscard(m.deal)
	case AwaitPlay:
		h.Card = ptr(m.deal.LegalCards()[0])
	}
	return tidyHint(h)
}
