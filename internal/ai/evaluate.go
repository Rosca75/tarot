package ai

import (
	"math"
	"math/rand/v2"
	"slices"

	"tarot/internal/tarot"
)

// Evaluate estimates every action open to the player whose turn it is, the way
// level 4 does: it imagines the hidden cards many times, tries each action and
// plays the deal to the end. The options come in no particular order; the best
// one has the highest Value, in points of the final score. It returns nil when
// the player has nothing to decide.
//
// Playing a card: one Option per legal card (equivalent cards share a value).
// Discarding: the best discards only, there are too many to list them all.
func Evaluate(o tarot.Observation, budget Budget, rng *rand.Rand) []Option {
	switch {
	case o.Turn != o.Seat:
		return nil
	case o.Phase == tarot.Bidding:
		return evaluateBids(&o, budget, rng)
	case o.Phase == tarot.Calling:
		return evaluateCalls(&o, budget, rng)
	case o.Phase == tarot.Discarding:
		return evaluateDiscards(&o, budget, rng, nil)
	case o.Phase == tarot.Announcing:
		return evaluateSlam(&o, budget, rng)
	case o.Phase == tarot.Playing:
		return evaluateCards(&o, budget, rng)
	}
	return nil
}

// evaluateBids tries each bid, lets the others finish the bidding, and plays.
func evaluateBids(o *tarot.Observation, budget Budget, rng *rand.Rand) []Option {
	keep := &learnt.Keep[o.Players-3]
	out := explore(newBelief(o), len(o.LegalBids), slices.Index(o.LegalBids, usualBid(o)), budget.Setup, budget, rng,
		func(w *world, m *moods, i int) (tarot.Sim, bool) {
			taker, bid := auction(o, w, o.LegalBids[i])
			if taker < 0 {
				return tarot.Sim{}, false
			}
			g := start(open(o.Players, o.Dealer, w, taker, bid, tarot.NoCard, keep), w[hiddenPile])
			g.moods = m
			g.finish()
			return g.sim, true
		})
	for i := range out {
		out[i].Bid = o.LegalBids[i]
	}
	return out
}

// evaluateCalls tries each card that can be called.
func evaluateCalls(o *tarot.Observation, budget Budget, rng *rand.Rand) []Option {
	keep := &learnt.Keep[o.Players-3]
	out := explore(newBelief(o), len(o.Callable), slices.Index(o.Callable, callFrom(o.Hand, tarot.SetOf(o.Callable...))), budget.Setup, budget, rng,
		func(w *world, m *moods, i int) (tarot.Sim, bool) {
			g := start(open(o.Players, o.Dealer, w, o.Taker, o.Contract, o.Callable[i], keep), w[hiddenPile])
			g.moods = m
			g.finish()
			return g.sim, true
		})
	for i := range out {
		out[i].Card = o.Callable[i]
	}
	return out
}

// evaluateDiscards tries the discards given (or a dozen good ones). The last
// option announces a slam, if one of the discards makes it likely.
func evaluateDiscards(o *tarot.Observation, budget Budget, rng *rand.Rand, tries []tarot.CardSet) []Option {
	if tries == nil {
		tries = goodDiscards(o, rng, 12)
	}
	b := newBelief(o)
	try := func(chelem bool) tryOut {
		return func(w *world, m *moods, i int) (tarot.Sim, bool) {
			g := start(setupFrom(o, w, tries[i], chelem), o.Dog)
			g.moods = m
			g.finish()
			return g.sim, true
		}
	}
	out := explore(b, len(tries), 0, budget.Setup, budget, rng, try(false))
	for i := range out {
		out[i].Cards = tries[i].Cards()
	}
	likely := out[0]
	for _, option := range out {
		if option.Slam > likely.Slam {
			likely = option
		}
	}
	sure, ok := slamDiscard(o)
	if ok {
		likely.Cards = sure.Cards()
	}
	if ok || likely.Slam > 0.5 {
		tries = []tarot.CardSet{tarot.SetOf(likely.Cards...)}
		slam := explore(b, 1, 0, budget.Setup, budget, rng, try(true))[0]
		slam.Cards, slam.Chelem = likely.Cards, true
		out = append(out, slam)
	}
	return out
}

// EvaluateDiscard compares a discard chosen by somebody with the best ones. The
// first option is that discard. The phase must be Discarding.
func EvaluateDiscard(o tarot.Observation, cards []tarot.Card, budget Budget, rng *rand.Rand) []Option {
	theirs := tarot.SetOf(cards...)
	tries := []tarot.CardSet{theirs}
	for _, other := range goodDiscards(&o, rng, 12) {
		if other != theirs {
			tries = append(tries, other)
		}
	}
	return evaluateDiscards(&o, budget, rng, tries)
}

// evaluateSlam compares announcing a slam or not, before the first trick of a
// Garde sans or contre.
func evaluateSlam(o *tarot.Observation, budget Budget, rng *rand.Rand) []Option {
	out := explore(newBelief(o), 2, 0, budget.Setup, budget, rng,
		func(w *world, m *moods, i int) (tarot.Sim, bool) {
			g := start(setupFrom(o, w, w[hiddenPile], i == 1), tarot.CardSet{})
			g.moods = m
			g.finish()
			return g.sim, true
		})
	out[1].Chelem = true
	return out
}

// evaluateCards tries each card in the current trick.
func evaluateCards(o *tarot.Observation, budget Budget, rng *rand.Rand) []Option {
	mem := recall(o)
	v := seen(o, &mem)
	v.prepare()
	v.setPartner(o.Partner)
	cards := v.distinct().Cards()
	out := explore(newBelief(o), len(cards), v.natural(cards), budget.Worlds, budget, rng,
		func(w *world, m *moods, i int) (tarot.Sim, bool) {
			var hands [tarot.MaxPlayers]tarot.CardSet
			copy(hands[:], w[:])
			g := resume(o, &mem, hands, w.partner(o))
			g.play(cards[i])
			g.moods = m
			g.finish()
			return g.sim, true
		})
	// Give the cards set aside by distinct the value of their neighbour.
	all := make([]Option, 0, o.LegalCards.Len())
	i := -1
	for _, c := range o.LegalCards.Cards() {
		if i+1 < len(cards) && cards[i+1] == c {
			i++
		}
		option := out[i]
		option.Card = c
		all = append(all, option)
	}
	return all
}

// natural returns the index of the card level 3 would play.
func (v view) natural(cards []tarot.Card) int {
	v.legal = v.timeExcuse()
	good, w := v.sensible(), v.weights()
	choice, top := 0, math.Inf(-1)
	for i, c := range cards {
		if s := float64(v.score(c, w)); good.Has(c) && s > top {
			choice, top = i, s
		}
	}
	return choice
}

// setupFrom describes the deal just before the first trick, in an imagined world.
func setupFrom(o *tarot.Observation, w *world, pile tarot.CardSet, chelem bool) tarot.SimSetup {
	s := tarot.SimSetup{
		Players: o.Players, Leader: (o.Dealer + 1) % o.Players, Taker: o.Taker, Partner: w.partner(o),
		Bid: o.Contract, Called: o.Called, Chelem: chelem, Pile: pile,
	}
	copy(s.Hands[:], w[:o.Players])
	if o.Contract.ShowsDog() {
		s.Hands[o.Taker] = o.Hand.Minus(pile)
	}
	if chelem {
		s.Leader = o.Taker
	}
	return s
}

// goodDiscards proposes different sensible discards: it asks for the best one
// again and again, each time with slightly different opinions about the hand.
func goodDiscards(o *tarot.Observation, rng *rand.Rand, limit int) []tarot.CardSet {
	base := learnt.Keep[o.Players-3]
	list := []tarot.CardSet{bestDiscard(o, &base, tarot.CardSet{})}
	if pile, ok := slamDiscard(o); ok {
		list = append(list, pile)
	}
	for range limit * 5 {
		w := base
		for i := range w {
			w[i] += rng.NormFloat64() * 4
		}
		set, known := bestDiscard(o, &w, tarot.CardSet{}), false
		for _, other := range list {
			known = known || other == set
		}
		if !known && len(list) < limit {
			list = append(list, set)
		}
	}
	return list
}
