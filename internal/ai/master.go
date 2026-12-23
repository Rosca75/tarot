package ai

import (
	"math"

	"tarot/internal/tarot"
)

// master is level 4. It knows everything level 3 knows, and uses it to simulate
// the rest of the deal for each possible action. It starts from what level 3
// would do, the natural option, and changes its mind when the simulations show
// something better.
type master struct {
	player
	budget Budget
}

// caution is how sure level 4 wants to be before it leaves the natural option,
// in standard errors. Simulations are noisy: believing the highest average, it
// played worse than level 3 in many quiet positions.
const caution = 1.0

// unusual is how much better a card must be, in points at multiplier 1, for
// level 4 to go against a principle, such as not risking the Petit.
const unusual = 4.0

// thirst is what level 4 gives up for the pleasure of playing, in points paid by
// each defender.
const thirst = 10.0

// reckless is true for a contract without the dog that is not nearly certain. The
// simulations like the high stakes, but at a real table these bids are rare events.
func reckless(option *Option) bool {
	return option.Bid == tarot.GardeSans && option.Win < 0.8 || option.Bid == tarot.GardeContre && option.Win < 0.92
}

// slamConfidence is the success rate wanted in the simulations before announcing
// a slam.
const slamConfidence = 0.9

// enough is the number of deals imagined per card. In tournaments with four
// players, 400 were not better than 100.
const enough = 128

// think evaluates the possible actions.
func (m *master) think(o *tarot.Observation) []Option {
	b := m.budget
	b.Worlds, b.Setup, b.hurry = min(b.Worlds, enough), min(b.Setup, 2*enough), true
	return Evaluate(*o, b, m.rng)
}

// Bid is bolder than the advice of Recommend: when level 3 would play the hand,
// passing must be clearly better. Always waiting for a sure profit is no fun for
// the others: with four players, one deal in three was thrown away.
func (m *master) Bid(o tarot.Observation) tarot.Bid {
	options := m.think(&o)
	best := options[Recommend(o, options)]
	if best.Bid != tarot.Pass || usualBid(&o) == tarot.Pass {
		return best.Bid
	}
	top := best.gain - thirst*float64(o.Players-1)
	for _, option := range options {
		if s := option.gain - caution*option.doubt; option.Bid != tarot.Pass && !reckless(&option) && s > top {
			best, top = option, s
		}
	}
	return best.Bid
}

func (m *master) Call(o tarot.Observation) tarot.Card { return m.choose(&o).Card }

func (m *master) Discard(o tarot.Observation) ([]tarot.Card, bool) {
	best := m.choose(&o)
	return best.Cards, best.Chelem
}

func (m *master) Announce(o tarot.Observation) bool { return m.choose(&o).Chelem }

func (m *master) Play(o tarot.Observation) (tarot.Card, tarot.Poignee) {
	if o.LegalCards.Len() == 1 && len(o.AvailablePoignees) == 0 {
		return o.LegalCards.Lowest(), tarot.NoPoignee
	}
	best := m.choose(&o)
	if len(o.AvailablePoignees) > 0 && best.Win > m.skill.handful {
		return best.Card, o.AvailablePoignees[len(o.AvailablePoignees)-1]
	}
	return best.Card, tarot.NoPoignee
}

// choose thinks, then decides.
func (m *master) choose(o *tarot.Observation) Option {
	options := m.think(o)
	return options[Recommend(*o, options)]
}

// Recommend returns the index of the option level 4 would choose, given the
// result of Evaluate for the same observation. It is not always the one with the
// highest Value: a small gain may be due to chance, so level 4 prefers the
// natural option, what level 3 would do, unless another is better almost surely.
func Recommend(o tarot.Observation, options []Option) int {
	handicap := func(tarot.Card) float64 { return 0 }
	if o.Phase == tarot.Playing {
		handicap = handicaps(&o)
	}
	best, top := 0, math.Inf(-1)
	for i, option := range options {
		s := option.gain - caution*option.doubt - handicap(option.Card)
		if reckless(&option) {
			continue
		}
		if option.Chelem {
			if option.Slam < slamConfidence {
				continue
			}
			s = math.Inf(1)
		}
		if s > top {
			best, top = i, s
		}
	}
	return best
}

// handicaps gives what to take off the gain of each card: a lot for those that
// nobody would play, a little for those that go against a principle.
func handicaps(o *tarot.Observation) func(tarot.Card) float64 {
	mem := recall(o)
	v := seen(o, &mem)
	v.prepare()
	v.setPartner(o.Partner)
	v.legal = v.timeExcuse()
	good := v.sensible()
	return func(c tarot.Card) float64 {
		if !good.Has(c) {
			return math.Inf(1)
		}
		var f features
		if v.describe(c, &f); v.principle(c, &f) < 0 {
			return unusual * stake(o)
		}
		return 0
	}
}

// stake is what one point at multiplier 1 is worth in the score of the player.
func stake(o *tarot.Observation) float64 {
	k := o.Contract.Multiplier()
	if o.Seat == o.Taker {
		k *= o.Players - 1 // paid by every defender
	}
	return float64(k)
}
