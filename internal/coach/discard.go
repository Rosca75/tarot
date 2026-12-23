package coach

import (
	"tarot/internal/ai"
	"tarot/internal/tarot"
)

// hintDiscard advises what to put aside after taking the dog.
func (s *study) hintDiscard() Hint {
	option, ideas := s.pickDiscard()
	return Hint{Kind: kindDiscard, Cards: tarot.SetOf(option.Cards...).Display(), Chelem: option.Chelem,
		Reasons: best(ideas, 3)}
}

// pickDiscard chooses, among the discards that are nearly as good as the best, the
// one that is easiest to explain.
func (s *study) pickDiscard() (ai.Option, []idea) {
	choice := s.options[s.advised]
	ideas := discardIdeas(s.o, choice)
	if choice.Chelem {
		return choice, ideas
	}
	top, reference := strength(ideas), choice.Value
	for _, option := range s.options {
		gap := (reference - option.Value) / stake(s.o)
		if option.Chelem || gap > tolerance {
			continue
		}
		list := discardIdeas(s.o, option)
		if score := strength(list) - lesson*max(gap, 0); score > top+0.01 {
			choice, ideas, top = option, list, score
		}
	}
	return choice, ideas
}

// discardIdeas explains a discard.
func discardIdeas(o *tarot.Observation, option ai.Option) (list []idea) {
	pile := tarot.SetOf(option.Cards...)
	kept := o.Hand.Minus(pile)
	if option.Chelem {
		list = append(list, say("slamLikely", 3, "percent", percent(option.Slam)), say("slamStakes", 1.7))
	}
	if !pile.OfSuit(tarot.Trumps).IsEmpty() {
		list = append(list, say("discardTrumps", 2.6))
	}
	if voids := emptied(o.Hand, pile); !kept.OfSuit(tarot.Trumps).IsEmpty() {
		if len(voids) == 1 {
			list = append(list, say("discardVoid", 2.4, "suit", voids[0]))
		} else if len(voids) > 1 {
			list = append(list, say("discardVoids", 2.6, "suits", voids))
		}
	}
	if c := saved(o.Hand, pile); c != tarot.NoCard {
		list = append(list, say("discardSafe", 2, "card", c))
	}
	if points := int(pile.Points() / 2); points >= 6 {
		list = append(list, say("discardPoints", 1.4, "points", points))
	} else if pile.OfSuit(tarot.Trumps).IsEmpty() && int(pile.Points()) <= pile.Len()+2 {
		list = append(list, say("discardSmall", 1.1))
	}
	if list = append(list, keptIdeas(kept)...); len(list) == 0 {
		list = append(list, say("simulated", 1))
	}
	return list
}

// keptIdeas is about what stays in the hand.
func keptIdeas(kept tarot.CardSet) (list []idea) {
	longest, n := tarot.Spades, 0
	for s := tarot.Spades; s <= tarot.Clubs; s++ {
		if kept.Has(tarot.NewCard(s, tarot.King)) && kept.Has(tarot.NewCard(s, tarot.Queen)) {
			list = append(list, say("keepMarriage", 1.2, "suit", s))
		}
		if l := kept.OfSuit(s).Len(); l > n {
			longest, n = s, l
		}
	}
	if n >= 5 {
		list = append(list, say("keepLong", 1.1, "suit", longest, "n", n))
	}
	return list
}

// emptied lists the suits that a discard takes away completely.
func emptied(hand, pile tarot.CardSet) (suits []tarot.Suit) {
	for s := tarot.Spades; s <= tarot.Clubs; s++ {
		if held := hand.OfSuit(s); !held.IsEmpty() && pile.Contains(held) {
			suits = append(suits, s)
		}
	}
	return suits
}

// saved returns the best court card of a discard that has no king to protect it: in
// hand, it could be captured. NoCard if there is none.
func saved(hand, pile tarot.CardSet) tarot.Card {
	found := tarot.NoCard
	for rest := pile; !rest.IsEmpty(); {
		c := rest.Pop()
		if good(c) && !hand.Has(tarot.NewCard(c.Suit(), tarot.King)) && (found == tarot.NoCard || c.Value() > found.Value()) {
			found = c
		}
	}
	return found
}

// discardCons lists what is wrong in a discard, compared with the advised one.
func discardCons(o *tarot.Observation, theirs, better []tarot.Card) (list []idea) {
	pile, other := tarot.SetOf(theirs...), tarot.SetOf(better...)
	if voids := emptied(o.Hand, other); len(voids) > len(emptied(o.Hand, pile)) {
		for _, s := range voids {
			if !pile.Contains(o.Hand.OfSuit(s)) {
				list = append(list, say("voidMissed", 2.2, "suit", s))
				break
			}
		}
	}
	for s := tarot.Spades; s <= tarot.Clubs; s++ {
		king, queen := tarot.NewCard(s, tarot.King), tarot.NewCard(s, tarot.Queen)
		switch {
		case pile.Has(queen) && !other.Has(queen) && o.Hand.Has(king):
			list = append(list, say("marriageSplit", 2, "suit", s))
		case other.Has(queen) && !pile.Has(queen) && !o.Hand.Has(king):
			list = append(list, say("queenKept", 2.1, "card", queen))
		}
	}
	return list
}
