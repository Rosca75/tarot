package coach

import (
	"math"
	"slices"

	"tarot/internal/ai"
	"tarot/internal/tarot"
)

const (
	// tolerance: a card that costs at most this much (in points of a simple contract)
	// may be advised instead of the best one, if it is easier to explain. The
	// simulations cannot tell such cards apart anyway.
	tolerance = 1.5
	// lesson: how much a gap weighs against a good explanation.
	lesson = 1.2
	// faulty is the weight from which an idea against a card means a real fault.
	faulty = 1.5
)

// value of a legal card in a list of options.
func cardValue(options []ai.Option, c tarot.Card) float64 {
	for i := range options {
		if options[i].Card == c {
			return options[i].Value
		}
	}
	return math.Inf(-1)
}

// hintPlay advises a card.
func (s *study) hintPlay() Hint {
	f := newFacts(s.o)
	c, ideas := s.pickCard(f)
	return Hint{Kind: kindPlay, Card: &c, Reasons: best(withoutRules(ideas), 3)}
}

// rules recall what the player may do. The screen already shows it.
var rules = map[string]bool{"mustFollow": true, "mustTrump": true, "mustGoOver": true, "freeDiscard": true, "onlyCard": true}

// withoutRules forgets the reminders of the rules when there is something better to
// say: repeated trick after trick, they would hide the real reason.
func withoutRules(ideas []idea) []idea {
	if !slices.ContainsFunc(ideas, func(i idea) bool { return !rules[i.Code] && (i.weight >= 1 || i.Code == "simulated") }) ||
		slices.ContainsFunc(ideas, func(i idea) bool { return i.Code == "onlyCard" }) {
		return ideas
	}
	return slices.DeleteFunc(slices.Clone(ideas), func(i idea) bool { return rules[i.Code] })
}

// pickCard chooses among the cards that are nearly as good as the best the one that
// illustrates a principle, and explains it.
func (s *study) pickCard(f *facts) (tarot.Card, []idea) {
	if s.forced() {
		c := s.o.LegalCards.Lowest()
		ideas := []idea{say("onlyCard", 1)}
		for _, i := range f.pros(c) {
			if i.Code == "mustFollow" || i.Code == "mustTrump" {
				ideas = append(ideas, idea{i.Reason, 2})
			}
		}
		return c, ideas
	}
	choice := s.options[s.advised].Card
	ideas := f.explain(choice)
	worst := fault(f.cons(choice, tarot.NoCard))
	top := strength(ideas) - worst
	reference, unit := s.options[s.advised].Value, stake(s.o)
	// The best card in the simulations goes against a principle: a beginner had better
	// follow the principle, unless it is much worse here.
	limit := tolerance
	if worst >= faulty {
		limit, top = max(limit, 3*worst), math.Inf(-1)
	}
	if f.reckless(choice) {
		limit = math.Inf(1) // never the Petit where it can be taken, whatever the figures say
	}
	for _, option := range s.options {
		gap := (reference - option.Value) / unit
		if option.Card == choice || gap > limit {
			continue
		}
		against := fault(f.cons(option.Card, tarot.NoCard))
		if against >= faulty {
			continue
		}
		list := f.explain(option.Card)
		if score := strength(list) - against - lesson*max(gap, 0); score > top+0.01 {
			choice, ideas, top = option.Card, list, score
		}
	}
	return s.humble(f, choice, ideas)
}

// humble replaces a worthless card by a lower one of the same suit that does the same
// job: a beginner should not wonder why the 8 rather than the 2.
func (s *study) humble(f *facts, c tarot.Card, ideas []idea) (tarot.Card, []idea) {
	if c.Value() > 1 || c.IsTrump() {
		return c, ideas
	}
	for rest := s.o.LegalCards.OfSuit(c.Suit()); ; {
		low := rest.Pop()
		if low == c {
			return c, ideas
		}
		list := f.explain(low)
		gap := (cardValue(s.options, c) - cardValue(s.options, low)) / stake(s.o)
		if gap <= tolerance/2 && heaviest(list) == heaviest(ideas) && fault(f.cons(low, tarot.NoCard)) < faulty {
			return low, list
		}
	}
}

// reckless is true for the Petit played where an opponent may take it, although there
// was another trump, or another card to lead, and enough tricks left to save it.
func (f *facts) reckless(c tarot.Card) bool {
	if c != tarot.Petit || f.left <= 2 || f.after(c) == ours {
		return false
	}
	return f.led == tarot.ExcuseSuit && f.o.LegalCards.Minus(tarot.SetOf(tarot.Petit, tarot.Excuse)).Len() > 0 ||
		f.o.LegalCards.OfSuit(tarot.Trumps).Len() > 1
}

// explain lists the ideas for a card, and admits it when there is no principle to
// quote: the advice then comes from the simulations only.
func (f *facts) explain(c tarot.Card) []idea {
	ideas := f.pros(c)
	for _, i := range ideas {
		if i.weight >= 0.9 {
			return ideas
		}
	}
	return append(ideas, say("simulated", 0.8))
}

// fault is the weight of the worst idea against a card.
func fault(cons []idea) (worst float64) {
	for _, i := range cons {
		worst = max(worst, i.weight)
	}
	return worst
}
