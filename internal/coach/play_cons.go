package coach

import "tarot/internal/tarot"

// cons lists the principles that a card goes against. better is the card to compare
// it with (the advised one), or NoCard when looking for the advice itself. The heaviest
// ideas are the faults that everybody would call a mistake.
func (f *facts) cons(c, better tarot.Card) (list []idea) {
	result := f.after(c)
	if f.left == 2 && f.o.Hand.Has(tarot.Excuse) && !c.IsExcuse() && !f.sweeping() {
		list = append(list, say("excuseLate", 3))
	}
	if c == tarot.Petit && result != ours && f.left > 2 {
		list = append(list, say("petitRisked", 3))
	}
	if f.petit >= 0 && f.sides[f.petit] != ally && !f.takes(c) && result == lost {
		if w := f.winner(better); w != tarot.NoCard {
			list = append(list, say("petitMissed", 3, "best", w))
		}
	}
	if c.IsTrump() {
		return append(list, f.trumpCons(c, better)...)
	}
	if c.IsExcuse() {
		return append(list, f.excuseCons()...)
	}
	list = append(list, f.pointCons(c, result)...)
	if result == ours && !f.takes(c) && c.Value() == 1 {
		if x := f.gift(better); x != tarot.NoCard {
			list = append(list, say("feedMissed", 2, "best", x))
		}
	}
	return append(list, f.winCons(c, better)...)
}

// pointCons is about good cards put where an opponent will take them.
func (f *facts) pointCons(c tarot.Card, result outcome) []idea {
	if !good(c) {
		return nil
	}
	if result == lost {
		if f.cheap(c) {
			return []idea{say("gavePoints", 2.6, "lost", c, "player", f.holder)}
		}
		return nil
	}
	if result == ours {
		return nil
	}
	if f.beyondReach(c) && f.cheap(c) {
		return []idea{say("gaveMaster", 2.2, "lost", c, "player", f.holder, "card", f.best)}
	}
	if f.led == tarot.ExcuseSuit {
		if s := f.ruffer(c.Suit()); s >= 0 {
			return []idea{say("ruffedLead", 2.4, "suit", c.Suit(), "player", s)}
		}
	}
	// Being beaten in its own suit is the danger one can avoid by waiting.
	if by := f.threat(c); by >= 0 && f.takes(c) && !above(c, f.known.Seats[by].Can).IsEmpty() && f.cheap(c) {
		return []idea{say("exposed", 1.8, "lost", c, "player", by)}
	}
	return nil
}

// beyondReach is true if c goes to a trick that an opponent holds with the best card of
// its suit: only a ruff could take it back, and no partner to come is known to ruff.
func (f *facts) beyondReach(c tarot.Card) bool {
	if f.holder < 0 || f.sides[f.holder] != foe || f.takes(c) || f.best.IsTrump() || !above(f.best, f.out).IsEmpty() {
		return false
	}
	for _, s := range f.later {
		k := &f.known.Seats[s]
		if f.sides[s] != foe && k.Void[f.led] && !k.Can.OfSuit(tarot.Trumps).IsEmpty() {
			return false
		}
	}
	return true
}

// cheap is true if a worthless card could be played instead of c.
func (f *facts) cheap(c tarot.Card) bool {
	for rest := f.o.LegalCards; !rest.IsEmpty(); {
		if x := rest.Pop(); x != c && x.Value() == 1 {
			return true
		}
	}
	return false
}

// trumpCons is about trumps that are too high, or led by a defender.
func (f *facts) trumpCons(c, better tarot.Card) (list []idea) {
	trumps := f.o.LegalCards.OfSuit(tarot.Trumps)
	if f.led == tarot.ExcuseSuit {
		if f.defender() && 2*trumps.Len() < f.o.Hand.Len() {
			list = append(list, say("trumpLead", 2))
		}
		return list
	}
	for rest := trumps; !rest.IsEmpty(); {
		x := rest.Pop()
		if x >= c {
			break
		}
		// Two cards do the same job when they both win, both lose, or both stay
		// under a higher trump.
		same := f.after(x) == f.after(c) && f.after(c) != open || !f.takes(c)
		if x == tarot.Petit || c.Rank()-x.Rank() < 3 || !same {
			continue
		}
		if better != tarot.NoCard && better.IsTrump() && better < c && f.after(better) == f.after(c) && better != tarot.Petit {
			x = better // the card that is advised, to speak of one card only
		}
		return append(list, say("trumpTooHigh", 1.6, "best", x))
	}
	return list
}

// excuseCons is about the Excuse played for nothing.
func (f *facts) excuseCons() []idea {
	if f.led == tarot.ExcuseSuit && f.left > 3 {
		return []idea{say("excuseLed", 1.5)}
	}
	if f.led == tarot.ExcuseSuit || f.left <= 3 || !f.spendable() {
		return nil
	}
	return []idea{say("excuseWasted", 1.6)}
}

// spendable is true if a worthless card, or a small trump, could be played.
func (f *facts) spendable() bool {
	for rest := f.o.LegalCards; !rest.IsEmpty(); {
		if x := rest.Pop(); x.Value() == 1 && (!x.IsTrump() || x.Rank() <= smallTrump) {
			return true
		}
	}
	return false
}

// winCons is about a trick left to the others although it could be won.
func (f *facts) winCons(c, better tarot.Card) []idea {
	w := f.winner(better)
	points := int(f.table / 2)
	if w == tarot.NoCard || f.led == tarot.ExcuseSuit || f.takes(c) || f.after(c) == ours || points < 4 {
		return nil
	}
	return []idea{say("winMissed", 2, "best", w, "points", points)}
}

// winner returns better if it wins the trick for sure, by itself.
func (f *facts) winner(better tarot.Card) tarot.Card {
	if better != tarot.NoCard && f.takes(better) && f.after(better) == ours {
		return better
	}
	return tarot.NoCard
}

// gift returns better if it puts points in a trick that is ours anyway.
func (f *facts) gift(better tarot.Card) tarot.Card {
	if better != tarot.NoCard && good(better) && !f.takes(better) && f.after(better) == ours {
		return better
	}
	return tarot.NoCard
}
