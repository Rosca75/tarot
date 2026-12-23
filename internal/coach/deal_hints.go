package coach

import (
	"math"
	"slices"

	"tarot/internal/ai"
	"tarot/internal/tarot"
)

// Advice before the first trick: bid, call, slam. The discard has its own file.

// hintBid advises a bid and counts what makes the hand strong or weak.
func (s *study) hintBid() Hint {
	bid := tarot.Pass
	var ideas []idea
	if !s.forced() {
		option := s.prudent(s.options[s.advised])
		bid, ideas = option.Bid, s.bidReasons(option)
	}
	return Hint{Kind: kindBid, Bid: &bid, Reasons: best(ideas, 3)}
}

// What the coach wants before it advises a bid: chances of winning. A bolder bid may
// be a good bet in the long run, but a beginner would only remember the crash.
const (
	sureSans  = 0.96 // a contract without the dog
	fairGarde = 0.55 // a Garde rather than a Petite
	fairTry   = 0.47 // a Petite rather than a pass
)

// prudent replaces the bid of level 4 by a more modest one when its chances are too low.
func (s *study) prudent(option ai.Option) ai.Option {
	if option.Bid > tarot.Garde && option.Win < sureSans {
		modest := ai.Option{Value: math.Inf(-1)}
		for _, other := range s.options {
			if other.Bid <= tarot.Garde && other.Value > modest.Value {
				modest = other
			}
		}
		option = modest
	}
	if option.Bid >= tarot.Garde && option.Win >= fairGarde {
		return option
	}
	// An even bet at the lowest stake is worth trying: that is how one learns.
	if petite := s.offer(tarot.Petite); petite.Win >= fairTry && petite.Bid == tarot.Petite {
		return petite
	}
	return s.offer(tarot.Pass)
}

// offer returns the option for a bid, or for passing if that bid is not allowed.
func (s *study) offer(bid tarot.Bid) (found ai.Option) {
	for _, option := range s.options {
		if option.Bid == bid || option.Bid == tarot.Pass && found.Bid != bid {
			found = option
		}
	}
	return found
}

// boldest is the bid of level 4, which takes more risks than the coach.
func (s *study) boldest() tarot.Bid { return s.options[s.advised].Bid }

// forTaking and forPassing are the ideas that only make sense with one of the answers.
// Said with the other, they would look like a mistake of the coach.
var (
	forTaking = map[string]bool{"twoOudlers": true, "threeOudlers": true, "manyTrumps": true, "highTrumps": true,
		"kings": true, "bidVoid": true, "averageTrumps": true}
	forPassing = map[string]bool{"noOudler": true, "fewTrumps": true, "noKing": true, "averageTrumps": true}
)

// bidReasons lists the ideas that go the same way as a bid.
func (s *study) bidReasons(option ai.Option) []idea {
	taking := option.Bid != tarot.Pass
	list := append(handIdeas(s.o, taking), s.bidIdeas(option)...)
	return slices.DeleteFunc(list, func(i idea) bool {
		if taking {
			return forPassing[i.Code] && !forTaking[i.Code]
		}
		return forTaking[i.Code] && !forPassing[i.Code]
	})
}

// average number of trumps in a hand with 3, 4 and 5 players, rounded.
var averageTrumps = [3]int{6, 5, 4}

// handIdeas counts the elements of a hand. The ideas that go the same way as the bid
// (taking it, or passing) weigh more.
func handIdeas(o *tarot.Observation, taking bool) (list []idea) {
	pro, con := 2.0, 0.9
	if !taking {
		pro, con = con, pro
	}
	hand, trumps := o.Hand, o.Hand.OfSuit(tarot.Trumps)
	held := oudlers(hand)
	points := int(tarot.Target(held) / 2)
	codes := [4]string{"noOudler", "oneOudler", "twoOudlers", "threeOudlers"}
	weights := [4]float64{con + 0.4, 1, pro + 0.4, pro + 0.8}
	list = append(list, say(codes[held], weights[held], "points", points))

	n, average := trumps.Len(), averageTrumps[o.Players-3]
	switch {
	case n >= average+2:
		list = append(list, say("manyTrumps", pro+0.2, "trumps", n, "average", average))
	case n >= average:
		list = append(list, say("averageTrumps", 1, "trumps", n, "average", average))
	default:
		list = append(list, say("fewTrumps", con+0.2, "trumps", n, "average", average))
	}
	if high := trumps.Intersect(tarot.TrumpsAbove(14)).Len(); high >= 2 {
		list = append(list, say("highTrumps", pro-0.4+float64(high)/10, "n", high))
	}
	kings, void := 0, tarot.ExcuseSuit
	for suit := tarot.Spades; suit <= tarot.Clubs; suit++ {
		if hand.Has(tarot.NewCard(suit, tarot.King)) {
			kings++
		}
		if hand.OfSuit(suit).IsEmpty() {
			void = suit
		}
	}
	if kings >= 2 {
		list = append(list, say("kings", pro-0.3+float64(kings)/10, "n", kings))
	} else if kings == 0 {
		list = append(list, say("noKing", con-0.4))
	}
	if void != tarot.ExcuseSuit && n >= average {
		list = append(list, say("bidVoid", pro-0.3, "suit", void))
	}
	return list
}

// bidIdeas is what the simulations and the other bids add.
func (s *study) bidIdeas(chosen ai.Option) (list []idea) {
	if chosen.Bid > tarot.Garde {
		list = append(list, say("skipDog", 2.5, "bid", chosen.Bid))
	}
	shown := s.contract(chosen)
	switch {
	case shown.Bid == tarot.Pass:
	case chosen.Bid == tarot.Petite && chosen.Win < fairGarde:
		list = append(list, chanceIdea("evenChance", shown))
	case chosen.Bid != tarot.Pass || shown.Win < 0.5: // the chances of a bid that was rejected must explain why
		list = append(list, chanceIdea("chance", shown))
	}
	if chosen.Bid != tarot.Pass {
		return list
	}
	for _, b := range s.o.Bids {
		if b.Bid != tarot.Pass && b.Bid == s.highest() {
			list = append(list, say("alreadyBid", 1.2, "player", b.Seat, "bid", b.Bid))
		}
	}
	return list
}

// chanceIdea gives the chance of a contract, with the given code. A very small one is said
// without a figure, which would not be reliable.
func chanceIdea(code string, option ai.Option) idea {
	if option.Win < 0.05 {
		return say("chanceNone", 2.1, "bid", option.Bid)
	}
	return say(code, 2.1, "bid", option.Bid, "percent", percent(option.Win))
}

// contract returns the option to talk about: the bid itself or, when passing, the
// lowest contract that could be bid.
func (s *study) contract(chosen ai.Option) ai.Option {
	if chosen.Bid != tarot.Pass {
		return chosen
	}
	lowest := ai.Option{}
	for _, option := range s.options {
		if option.Bid != tarot.Pass && (lowest.Bid == tarot.Pass || option.Bid < lowest.Bid) {
			lowest = option
		}
	}
	return lowest
}

// highest is the best bid made so far.
func (s *study) highest() tarot.Bid {
	top := tarot.Pass
	for _, b := range s.o.Bids {
		top = max(top, b.Bid)
	}
	return top
}

// hintCall advises a card to call.
func (s *study) hintCall() Hint {
	c := s.o.Callable[0]
	if !s.forced() {
		c = s.options[s.advised].Card
	}
	return Hint{Kind: kindCall, Card: &c, Reasons: best(callIdeas(s.o, c), 3)}
}

// callIdeas explains why a card is good to call.
func callIdeas(o *tarot.Observation, c tarot.Card) (list []idea) {
	if c.Rank() < tarot.King {
		list = append(list, say("callLower", 2.2))
	}
	if o.Hand.Has(c) {
		return append(list, say("callOwn", 2))
	}
	suit := c.Suit()
	list = append(list, say("callMissing", 2, "card", c))
	n := o.Hand.OfSuit(suit).Len()
	if below := c - 1; o.Hand.Has(below) && c.Rank() == tarot.King {
		list = append(list, say("callQueen", 1.8, "card", c, "best", below))
	}
	switch {
	case n == 0:
		list = append(list, say("callVoid", 1, "suit", suit))
	case n >= 2:
		list = append(list, say("callSome", 1.5, "suit", suit, "n", n))
	}
	return list
}

// hintAnnounce advises on announcing a slam before the first trick.
func (s *study) hintAnnounce() Hint {
	option := s.options[s.advised]
	return Hint{Kind: kindAnnounce, Chelem: option.Chelem, Reasons: best(slamIdeas(option), 3)}
}

// rare is the chance under which a slam is said to happen hardly ever.
const rare = 0.02

// slamIdeas explains the answer to "will you announce a slam?".
func slamIdeas(option ai.Option) []idea {
	stakes := say("slamStakes", 1.5)
	switch {
	case option.Chelem:
		return []idea{say("slamLikely", 2, "percent", percent(option.Slam)), stakes}
	case option.Slam < rare:
		return []idea{say("slamNever", 2), stakes}
	}
	return []idea{say("slamUnlikely", 2, "percent", percent(option.Slam)), stakes}
}
