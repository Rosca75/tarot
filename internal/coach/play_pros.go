package coach

import "tarot/internal/tarot"

// This file finds what speaks for a card when a trick is already started. Every
// idea states a fact that is certain, or that the text presents as a possibility.

const (
	knightValue tarot.Half = 5 // a card "with points": knight, queen, king or oudler
	smallTrump             = 8 // trumps up to this one are easily spent
)

// good is true for the court cards worth protecting or giving.
func good(c tarot.Card) bool { return !c.IsTrump() && !c.IsExcuse() && c.Value() >= knightValue }

// pros lists the ideas in favour of playing c.
func (f *facts) pros(c tarot.Card) []idea {
	if f.led == tarot.ExcuseSuit {
		return f.leadPros(c)
	}
	list := f.context(c)
	if c.IsExcuse() {
		return append(list, f.excusePros()...)
	}
	if c.IsTrump() && c != tarot.Petit && f.o.LegalCards.Has(tarot.Petit) && f.after(tarot.Petit) != ours {
		list = append(list, say("keepPetit", 2.2))
	}
	if top, by := f.keepable(c); by >= 0 && f.after(c) == open {
		list = append(list, say("keepHigh", 2, "best", top, "player", by))
	}
	if f.takes(c) {
		return append(list, f.takingPros(c)...)
	}
	return append(list, f.givingPros(c)...)
}

// context recalls the rule that limits the choice.
func (f *facts) context(c tarot.Card) []idea {
	highest := 0
	for _, p := range f.o.Trick.Plays {
		if p.Card.IsTrump() {
			highest = max(highest, p.Card.Rank())
		}
	}
	trumps := f.o.Hand.OfSuit(tarot.Trumps)
	switch {
	case c.IsExcuse():
		return nil
	case f.led != tarot.Trumps && c.Suit() == f.led:
		return []idea{say("mustFollow", 0.6, "suit", f.led)}
	case trumps.IsEmpty() && f.led != tarot.Trumps:
		return []idea{say("freeDiscard", 0.6, "suit", f.led)}
	case trumps.IsEmpty():
		return nil
	case highest > 0 && c.Rank() < highest:
		if trumps.Remove(tarot.Petit); c != trumps.Lowest() {
			return nil
		}
		return []idea{say("cannotGoOver", 1.4, "n", highest)}
	case f.led != tarot.Trumps:
		list := []idea{say("mustTrump", 0.7, "suit", f.led)}
		if highest > 0 {
			list = append(list, say("mustGoOver", 0.8, "n", highest))
		}
		return list
	}
	return []idea{say("mustGoOver", 0.8, "n", highest)}
}

// takingPros is about a card that takes the lead of the trick.
func (f *facts) takingPros(c tarot.Card) (list []idea) {
	result := f.after(c)
	if f.petit >= 0 && f.sides[f.petit] == foe {
		list = append(list, say("catchPetit", 3, "player", f.petit))
	}
	if f.petit >= 0 && f.sides[f.petit] == ally && result == ours {
		list = append(list, say("savePetit", 3, "player", f.petit))
	}
	points := int(f.table / 2)
	if result != ours {
		if points >= 4 {
			list = append(list, say("takePoints", 1.4, "points", points))
		}
		return append(list, f.openPros(c)...)
	}
	switch {
	case c == tarot.Petit:
		list = append(list, say("petitHome", 3))
	case len(f.later) == 0:
		list = append(list, say("lastWins", 2))
	case c.IsTrump() && c != tarot.TwentyOne && above(c, f.out).IsEmpty():
		list = append(list, say("higherGone", 2.2, "card", c))
	default:
		list = append(list, say("winsSure", 2))
	}
	if points >= 4 {
		list = append(list, say("takePoints", 1.8, "points", points))
	}
	list = append(list, f.tallRuff(c)...)
	// The smallest card that wins leaves the others for later.
	if other := f.sureWinner(c, true); other != tarot.NoCard && f.sureWinner(c, false) == tarot.NoCard && c != tarot.Petit {
		list = append(list, say("cheapWinner", 1.9, "best", other))
	}
	return list
}

// sureWinner returns the highest (or lowest) other legal card of the same kind as c
// that also wins for sure, above c or below it. NoCard if there is none.
func (f *facts) sureWinner(c tarot.Card, higher bool) tarot.Card {
	found := tarot.NoCard
	for rest := f.o.LegalCards.OfSuit(c.Suit()); !rest.IsEmpty(); {
		x := rest.Pop()
		if x == tarot.Petit || !f.takes(x) || f.after(x) != ours {
			continue
		}
		if higher && x > c || !higher && x < c && found == tarot.NoCard {
			found = x
		}
	}
	return found
}

// openPros is about a card that takes the lead but may still be beaten.
func (f *facts) openPros(c tarot.Card) (list []idea) {
	if !c.IsTrump() {
		if above(c, f.out).IsEmpty() {
			return append(list, say("masterSuit", 2, "suit", c.Suit()))
		}
		return append(list, f.waiting(c)...)
	}
	if c == tarot.Petit {
		return f.lastChance()
	}
	over := f.o.LegalCards.OfSuit(tarot.Trumps)
	over.Remove(tarot.Petit) // too precious to be called a small trump
	if over.Lowest() == c && over.Highest() != c {
		list = append(list, say("cheapRuff", 1.2, "best", over.Highest()))
	}
	return append(list, f.tallRuff(c)...)
}

// tallRuff explains a trump that is not the lowest possible: a lower one would be in
// danger from an opponent who cannot beat this one.
func (f *facts) tallRuff(c tarot.Card) []idea {
	low := f.o.LegalCards.OfSuit(tarot.Trumps)
	low.Remove(tarot.Petit)
	if !c.IsTrump() || low.IsEmpty() || low.Lowest() >= c {
		return nil
	}
	for _, s := range f.later {
		if f.sides[s] == foe && f.canTake(s, low.Lowest(), f.led) && !f.canTake(s, c, f.led) {
			return []idea{say("noOverruff", 2.1, "player", s)}
		}
	}
	return nil
}

// givingPros is about a card that leaves the trick to somebody else.
func (f *facts) givingPros(c tarot.Card) (list []idea) {
	result := f.after(c)
	holder := f.sides[max(f.holder, 0)]
	switch {
	case holder == ally && result == ours && c == tarot.Petit:
		return append(list, say("petitHome", 3))
	case holder == ally && result == ours && c.Value() > 1:
		return append(list, say("feedSure", 2+float64(c.Value())/9, "player", f.holder))
	case holder == ally && good(c) && !above(c, f.out).IsEmpty():
		return append(list, say("feedLikely", 1.6, "player", f.holder))
	case holder == foe && result == lost:
		others := f.o.LegalCards.Minus(tarot.SetOf(c, tarot.Excuse))
		dearer, cheaper := false, false
		for rest := others; !rest.IsEmpty(); {
			x := rest.Pop()
			dearer = dearer || x.Value() > c.Value()
			cheaper = cheaper || x.Value() < c.Value()
		}
		if c.Value() == 1 && dearer {
			list = append(list, say("giveLittle", 2, "player", f.holder))
		} else if c.Value() == 1 && !cheaper && !c.IsTrump() && c == f.o.LegalCards.OfSuit(c.Suit()).Lowest() {
			list = append(list, say("nothingToGive", 1.5))
		} else if c.Value() > 1 && !cheaper && !f.o.LegalCards.Has(tarot.Excuse) {
			list = append(list, say("cheapestLoss", 1.6, "player", f.holder))
		}
	case holder == foe && f.helper() >= 0 && c.Value() == 1:
		list = append(list, say("letPartner", 1.4, "player", f.helper()))
	case c.Value() == 1 && !c.IsTrump() && !f.canLead(): // for trumps, see cannotGoOver
		list = append(list, say("cannotBeat", 1.3, "card", f.best))
	default:
		list = append(list, f.waiting(c)...)
	}
	return list
}

// waiting is about a worthless card in a trick that is not decided.
func (f *facts) waiting(c tarot.Card) []idea {
	if c.Value() > 1 || c.IsTrump() || f.after(c) != open {
		return nil
	}
	return []idea{say("riskLittle", 1.1)}
}

// canLead is true if one of the legal cards would take the lead of the trick.
func (f *facts) canLead() bool {
	for rest := f.o.LegalCards; !rest.IsEmpty(); {
		if f.takes(rest.Pop()) {
			return true
		}
	}
	return false
}

// keepable returns the highest legal card of the suit led when it is worth keeping
// rather than c, with a player who could beat it now. The player is -1 otherwise.
func (f *facts) keepable(c tarot.Card) (top tarot.Card, by int) {
	top = f.o.LegalCards.OfSuit(f.led).Highest()
	if top == tarot.NoCard || top == c || !good(top) || c.Value() > 1 || c.Suit() != f.led {
		return top, -1
	}
	if s := f.threat(top); s >= 0 && f.takes(top) {
		return top, s
	}
	return top, -1
}

// excusePros is about playing the Excuse in a trick started by somebody else.
func (f *facts) excusePros() []idea {
	if f.left == 2 && !f.sweeping() {
		return []idea{say("excuseNow", 3)}
	}
	// The cheapest card the player would have to give otherwise.
	cheapest := tarot.NoCard
	for rest := f.o.LegalCards.Minus(tarot.SetOf(tarot.Excuse)); !rest.IsEmpty(); {
		if x := rest.Pop(); cheapest == tarot.NoCard || x.Value() < cheapest.Value() {
			cheapest = x
		}
	}
	if cheapest != tarot.NoCard && cheapest.Value() >= knightValue && f.after(tarot.Excuse) == lost {
		return []idea{say("excuseSaves", 2.8, "card", cheapest)}
	}
	trumps := f.o.LegalCards.OfSuit(tarot.Trumps)
	if trumps.Remove(tarot.Petit); !trumps.IsEmpty() && trumps.Lowest().Rank() > smallTrump {
		return []idea{say("excuseTrump", 1.8, "card", trumps.Lowest())}
	}
	return []idea{say("excuseFree", 1)}
}
