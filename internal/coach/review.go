package coach

import (
	"math"
	"slices"

	"tarot/internal/ai"
	"tarot/internal/tarot"
)

// Losses that make a mistake, in points of a simple contract, per defender who pays.
// They are large on purpose: a false alarm teaches nothing and hurts. A fault that a
// principle explains is reported earlier than one that only the simulations see.
const (
	explained   = 2.0 // against a principle, or one of the basics was missed
	instructive = 5.0 // the advice has a good reason that the player missed
	unexplained = 8.0
	badBid      = 14.0 // a bid decides of everything: its value is much less precise
	badDiscard  = 10.0
	badCall     = 9.0
)

// basics are the reasons that a good player hardly ever overlooks. In the measures
// (see measure_test.go), beginners do so several times more often than level 3.
var basics = map[string]bool{
	"petitHome": true, "catchPetit": true, "savePetit": true, "keepPetit": true, "excuseSaves": true, "excuseNow": true,
	"feedSure": true, "keepHigh": true, "forceTaker": true, "returnSuit": true, "giveLittle": true,
}

// asGood: an action this near the best one is as good.
const asGood = 1.0

// verdict is what review needs to know about an action.
type verdict struct {
	loss   float64 // compared with the advice, in points of a simple contract
	limit  float64 // loss from which it is a mistake
	cons   []idea  // what the player did against the principles
	pros   []idea  // what speaks for the player's action
	praise bool    // the good choice was not obvious
}

// review judges an action. The advice is worked out as for a hint.
func (s *study) review(a Action) Feedback {
	hint := s.hint()
	f := Feedback{Verdict: verdictOK, Kind: s.kind, Best: hint, Reasons: []Reason{}}
	if s.forced() {
		return f
	}
	var v verdict
	switch s.kind {
	case kindBid:
		v = s.judgeBid(a.Bid, *hint.Bid)
	case kindCall:
		v = s.judgeCall(a.Card, *hint.Card)
	case kindDiscard:
		v = s.judgeDiscard(a, hint)
	case kindAnnounce:
		v = s.judgeSlam(a.Chelem, s.options[0].Slam)
	default:
		v = s.judgeCard(a.Card, *hint.Card)
	}
	switch {
	case v.loss >= v.limit:
		f.Verdict = verdictMistake
		f.Reasons = best(withoutRules(v.cons), 2)
		for _, r := range hint.Reasons { // what the better choice had for it
			said := slices.ContainsFunc(f.Reasons, func(x Reason) bool { return x.Code == r.Code })
			if len(f.Reasons) < 2 && !said && !rules[r.Code] {
				f.Reasons = append(f.Reasons, r)
			}
		}
		if points := int(math.Round(v.loss * stake(s.o))); points >= 2 {
			f.Reasons = append(f.Reasons, say("cost", 1, "points", points).Reason)
		}
	case v.praise && v.loss <= asGood:
		f.Verdict = verdictGreat
		f.Reasons = best(slices.DeleteFunc(v.pros, func(i idea) bool { return i.weight < 1 }), 2)
	}
	return f
}

// gap measures how much worse than the advice an action is. value finds an action in
// a list of options. If it looks like a mistake, the coach thinks again with other
// imagined deals and takes the average, to be sure.
func (s *study) gap(limit float64, pile []tarot.Card, value func([]ai.Option) (mine, advised float64)) float64 {
	mine, advised := value(s.evaluate(0, pile))
	loss := (advised - mine) / stake(s.o)
	if loss < limit*0.8 {
		return loss
	}
	mine, advised = value(s.evaluate(1, pile))
	return (loss + (advised-mine)/stake(s.o)) / 2
}

// judgeCard is about a card played.
func (s *study) judgeCard(c, advised tarot.Card) verdict {
	f := newFacts(s.o)
	v := verdict{limit: unexplained, cons: f.cons(c, advised), pros: f.pros(c)}
	missed := f.pros(advised)
	switch {
	case heaviest(v.cons) == "ruffedLead": // good players do it on purpose sometimes
		v.limit = instructive
	case fault(v.cons) >= faulty, basics[heaviest(missed)] && heaviest(missed) != heaviest(v.pros):
		v.limit = explained
	case fault(missed) >= 1.8 && heaviest(missed) != heaviest(v.pros):
		v.limit = instructive
	}
	if c == advised {
		v.praise = s.subtle(c) && fault(v.pros) >= 1.8
		return v
	}
	v.loss = s.gap(v.limit, nil, func(options []ai.Option) (float64, float64) {
		return cardValue(options, c), cardValue(options, advised)
	})
	if f.reckless(c) && 3*f.left > (tarot.Rules{Players: s.o.Players}).HandSize() {
		v.loss = max(v.loss, v.limit) // a mistake by principle, even if it often goes unpunished
	}
	v.praise = s.subtle(c) && fault(v.pros) >= 1.8 && fault(v.cons) < faulty
	return v
}

// heaviest is the code of the main idea of a list.
func heaviest(ideas []idea) (code string) {
	top := 0.0
	for _, i := range ideas {
		if i.weight > top {
			code, top = i.Code, i.weight
		}
	}
	return code
}

// subtle is true when most of the other choices are clearly worse: finding this one
// deserves a word.
func (s *study) subtle(c tarot.Card) bool {
	mine, worse, others := cardValue(s.options, c), 0, 0
	for _, option := range s.options {
		if option.Value == mine {
			continue // interchangeable cards share a value
		}
		others++
		if (mine-option.Value)/stake(s.o) >= 4 {
			worse++
		}
	}
	return others > 0 && 3*worse >= 2*others
}

// judgeBid is about a bid.
func (s *study) judgeBid(b, advised tarot.Bid) verdict {
	find := func(options []ai.Option, bid tarot.Bid) ai.Option {
		return options[slices.IndexFunc(options, func(o ai.Option) bool { return o.Bid == bid })]
	}
	v := verdict{limit: badBid}
	mine := find(s.options, b)
	v.pros = s.bidReasons(mine)
	if b >= tarot.Garde && b < s.boldest() {
		// Daring less than possible, with a Garde already, is no fault at all.
		v.limit = math.Inf(1)
		if v.praise = mine.Win >= 0.6; v.praise {
			v.pros = append(v.pros, say("couldDare", 3, "bid", s.boldest()))
		}
		return v
	}
	if b != advised {
		v.loss = s.gap(v.limit, nil, func(options []ai.Option) (float64, float64) {
			return find(options, b).Value, find(options, advised).Value
		})
		if b > advised {
			v.cons = []idea{chanceIdea("overbid", mine)}
		}
		return v
	}
	// Taking with a hand that the simulations like deserves a word; so does refusing
	// a hand that looks nice and is not.
	other := s.contract(ai.Option{})
	tempting := s.o.Hand.OfSuit(tarot.Trumps).Len() >= averageTrumps[s.o.Players-3]+2 || oudlers(s.o.Hand) > 1
	if b != tarot.Pass {
		v.praise = mine.Win >= 0.6 && (mine.Value-find(s.options, tarot.Pass).Value)/stake(s.o) >= badBid
	} else {
		v.praise = tempting && (mine.Value-other.Value)/stake(s.o) >= badBid
	}
	return v
}

// judgeCall is about the card called with five players.
func (s *study) judgeCall(c, advised tarot.Card) verdict {
	v := verdict{limit: badCall, pros: callIdeas(s.o, c)}
	if s.o.Hand.Has(c) && !s.o.Hand.Has(advised) {
		v.cons, v.limit = []idea{say("calledOwn", 2.5, "card", c)}, explained
	}
	if c != advised {
		v.loss = s.gap(v.limit, nil, func(options []ai.Option) (float64, float64) {
			return cardValue(options, c), cardValue(options, advised)
		})
	}
	v.praise = c == advised && s.o.Hand.Has(c-1) && s.subtle(c)
	return v
}

// judgeSlam is about announcing a slam, with the chance of making it.
func (s *study) judgeSlam(announced bool, chance float64) verdict {
	// Announcing wins 200 more points when it works and loses 200 when it does not.
	gain := 200 * (2*chance - 1) / float64(s.o.Contract.Multiplier())
	v := verdict{limit: unexplained}
	if announced {
		v.loss = max(0, -gain)
		v.cons = []idea{say("slamTooBold", 2.5, "percent", percent(chance)), say("slamStakes", 1.5)}
		if chance < rare {
			v.cons[0] = say("slamNever", 2.5)
		}
		v.pros = []idea{say("slamLikely", 2, "percent", percent(chance)), say("slamStakes", 1)}
		v.praise = chance >= 0.9
	} else if s.options[s.advised].Chelem {
		v.loss = max(0, gain)
	}
	return v
}

// judgeDiscard is about the cards put aside, and the slam announced with them.
func (s *study) judgeDiscard(a Action, hint Hint) verdict {
	theirs, advised := tarot.SetOf(a.Cards...), tarot.SetOf(hint.Cards...)
	find := func(options []ai.Option, set tarot.CardSet) (ai.Option, bool) {
		for _, option := range options {
			if !option.Chelem && tarot.SetOf(option.Cards...) == set {
				return option, true
			}
		}
		return ai.Option{}, false
	}
	// The discard may not be one of the usual ones: then it is judged with them.
	pile := []tarot.Card(nil)
	mine, known := find(s.options, theirs)
	if !known {
		pile = theirs.Cards()
		mine = s.evaluate(0, pile)[0]
	}
	if a.Chelem != hint.Chelem {
		if v := s.judgeSlam(a.Chelem, mine.Slam); v.loss >= v.limit {
			return v
		}
	}
	v := verdict{limit: badDiscard, cons: discardCons(s.o, a.Cards, hint.Cards), pros: discardIdeas(s.o, mine)}
	if theirs != advised {
		v.loss = s.gap(v.limit, pile, func(options []ai.Option) (float64, float64) {
			chosen, found := find(options, theirs)
			reference, same := find(options, advised)
			if !found || !same { // other discards were tried this time
				return mine.Value, s.options[s.advised].Value
			}
			return chosen.Value, reference.Value
		})
	}
	v.praise = fault(v.pros) >= 2
	return v
}

// oudlers counts the oudlers in a hand.
func oudlers(hand tarot.CardSet) (n int) {
	for _, c := range []tarot.Card{tarot.Petit, tarot.TwentyOne, tarot.Excuse} {
		if hand.Has(c) {
			n++
		}
	}
	return n
}
