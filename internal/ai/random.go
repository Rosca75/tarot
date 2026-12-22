package ai

import (
	"math/rand/v2"

	"tarot/internal/tarot"
)

// random plays any legal action. Temporary stand-in until the real levels exist.
type random struct{ rng *rand.Rand }

func (r *random) Bid(o tarot.Observation) tarot.Bid {
	if r.rng.IntN(3) > 0 || len(o.LegalBids) < 2 {
		return tarot.Pass
	}
	return o.LegalBids[1]
}
func (r *random) Call(o tarot.Observation) tarot.Card { return o.Callable[r.rng.IntN(len(o.Callable))] }
func (r *random) Discard(o tarot.Observation) ([]tarot.Card, bool) {
	var out []tarot.Card
	trumps := 0
	for _, c := range o.DiscardChoices.Cards() {
		if len(out) == o.DiscardCount {
			break
		}
		if c.IsTrump() {
			if trumps >= o.TrumpsToDiscard {
				continue
			}
			trumps++
		}
		out = append(out, c)
	}
	return out, false
}
func (r *random) Announce(o tarot.Observation) bool { return false }
func (r *random) Play(o tarot.Observation) (tarot.Card, tarot.Poignee) {
	return o.LegalCards.Nth(r.rng.IntN(o.LegalCards.Len())), tarot.NoPoignee
}
