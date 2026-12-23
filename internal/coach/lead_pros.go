package coach

import "tarot/internal/tarot"

// leadPros lists the ideas in favour of opening the trick with c (or of being the
// first to choose the suit, when only the Excuse is on the table).
func (f *facts) leadPros(c tarot.Card) []idea {
	switch {
	case c.IsExcuse():
		if f.left == 2 && !f.sweeping() {
			return []idea{say("excuseNow", 3)}
		}
		return []idea{say("excuseLead", 1)}
	case c.IsTrump():
		return f.leadTrump(c)
	}
	list := f.leadHigh(c)
	if s := f.suitPlan(c); s.weight > 0 {
		list = append(list, s)
	}
	suit := c.Suit()
	mine := f.o.Hand.OfSuit(suit)
	if mine.Len() == 1 && !good(c) && !f.o.Hand.OfSuit(tarot.Trumps).IsEmpty() {
		list = append(list, say("voidSoon", 1.5, "suit", suit))
	}
	if top := mine.Highest(); c.Value() == 1 && good(top) && !above(top, f.out).IsEmpty() {
		list = append(list, say("keepHonours", 1.3, "suit", suit, "best", top))
	}
	if c.Value() == 1 && f.after(c) != ours {
		list = append(list, say("smallLead", 0.9))
	}
	return list
}

// leadHigh is about a card that nobody can beat in its suit.
func (f *facts) leadHigh(c tarot.Card) []idea {
	if !above(c, f.out).IsEmpty() {
		return nil
	}
	suit := c.Suit()
	switch {
	case f.after(c) == ours && !f.foesMayRuff():
		return []idea{say("trumpsGone", 2.4, "suit", suit)}
	case f.after(c) == ours:
		return []idea{say("winsSure", 2)}
	case f.ruffer(suit) >= 0:
		return nil // somebody ruffs it for sure, or nearly
	case good(c) && f.out.OfSuit(suit).Len() >= f.o.Players:
		return []idea{say("cashEarly", 2, "suit", suit)}
	}
	return []idea{say("masterSuit", 1.6, "suit", suit)}
}

// suitPlan is the main reason to play a suit, whatever the card.
func (f *facts) suitPlan(c tarot.Card) idea {
	suit := c.Suit()
	taker := &f.known.Seats[max(f.o.Taker, 0)]
	if f.defender() && !good(c) && taker.Void[suit] && !taker.Can.OfSuit(tarot.Trumps).IsEmpty() {
		return say("forceTaker", 2.4, "suit", suit)
	}
	if by := f.opener(suit); by >= 0 && by != f.o.Seat && f.sides[by] == ally {
		return say("returnSuit", 1.9, "suit", suit, "player", by)
	}
	n := f.o.Hand.OfSuit(suit).Len()
	if n < 4 {
		return idea{}
	}
	for s := tarot.Spades; s <= tarot.Clubs; s++ {
		if f.o.Hand.OfSuit(s).Len() > n {
			return idea{}
		}
	}
	if f.defender() {
		return say("leadLong", 1.6, "suit", suit, "n", n)
	}
	return say("longSuit", 1.6, "suit", suit, "n", n)
}

// leadTrump is about opening with a trump. For a defender it is rarely a good idea
// (see trumpLead among the mistakes), so little is said in its favour.
func (f *facts) leadTrump(c tarot.Card) (list []idea) {
	out := f.trumpsOut()
	sure := f.after(c) == ours
	if c == tarot.Petit && !sure {
		return f.lastChance() // the weakest trump draws nothing
	}
	if !f.defender() {
		if sure && c != tarot.Petit && f.petitAtRisk() {
			list = append(list, say("huntPetit", 2.6))
		}
		mine := f.o.Hand.OfSuit(tarot.Trumps).Len()
		if n := out.Len(); n >= 2 && f.taker() && mine*(f.o.Players-1) > n {
			list = append(list, say("drawTrumps", 1.8, "n", n))
		} else if f.o.IAmPartner && n >= 2 {
			list = append(list, say("helpTrumps", 1.5))
		}
	}
	switch {
	case sure && c == tarot.Petit:
		list = append(list, say("petitHome", 3))
	case sure && c != tarot.TwentyOne && above(c, f.out).IsEmpty():
		list = append(list, say("higherGone", 1.7, "card", c))
	case sure:
		list = append(list, say("winsSure", 1.7))
	}
	if c != tarot.Petit && f.o.LegalCards.Has(tarot.Petit) && f.after(tarot.Petit) != ours {
		list = append(list, say("keepPetit", 1.1))
	}
	return list
}

// lastChance is the only thing to say for a Petit that may be taken: at the very end,
// keeping it is no safer.
func (f *facts) lastChance() []idea {
	if f.left <= 3 {
		return []idea{say("petitChance", 1.5)}
	}
	return nil
}

// petitAtRisk is true if an opponent, or somebody who may be one, can still hold the
// Petit and has to play in this trick.
func (f *facts) petitAtRisk() bool {
	for _, s := range f.later {
		if f.sides[s] != ally && f.known.Seats[s].Can.Has(tarot.Petit) {
			return true
		}
	}
	return false
}
