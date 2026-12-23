package coach

import "tarot/internal/tarot"

// side tells on whose side a player is, as far as the human can be sure.
type side int

const (
	unsure side = iota // five players, partner still secret
	ally
	foe
)

// outcome is what is certain about the current trick once a card is played.
type outcome int

const (
	open outcome = iota // it still depends on the players to come
	ours                // my side wins it for sure
	lost                // an opponent wins it for sure
)

// facts sums up what an attentive player can be certain of before playing a card.
type facts struct {
	o      *tarot.Observation
	known  tarot.Constraints
	sides  [tarot.MaxPlayers]side
	later  []int         // seats that play after me in this trick
	led    tarot.Suit    // suit to follow; ExcuseSuit if I may choose it
	best   tarot.Card    // card winning so far, or NoCard
	holder int           // who played it, or -1
	table  tarot.Half    // points on the table
	petit  int           // who put the Petit in this trick, or -1
	out    tarot.CardSet // cards that may be in somebody else's hand
	left   int           // tricks left, this one included
}

// newFacts studies the situation of a player about to play.
func newFacts(o *tarot.Observation) *facts {
	f := &facts{o: o, known: o.Constraints(), led: tarot.LedSuit(o.Trick.Plays), best: tarot.NoCard,
		holder: tarot.TrickWinner(o.Trick.Plays), petit: -1, left: o.Hand.Len()}
	for _, p := range o.Trick.Plays {
		f.table += p.Card.Value()
		if p.Seat == f.holder {
			f.best = p.Card
		}
		if p.Card == tarot.Petit {
			f.petit = p.Seat
		}
	}
	for i := 1; i < o.Players-len(o.Trick.Plays); i++ {
		f.later = append(f.later, (o.Seat+i)%o.Players)
	}
	for s := range o.Players {
		f.sides[s] = f.sideOf(s)
		if s != o.Seat {
			f.out = f.out.Union(f.known.Seats[s].Can)
		}
	}
	return f
}

// role helpers.
func (f *facts) taker() bool    { return f.o.Seat == f.o.Taker }
func (f *facts) defender() bool { return !f.taker() && !f.o.IAmPartner }

// sideOf compares a player with me. With five players, somebody who certainly does
// not hold the called card is not the partner.
func (f *facts) sideOf(seat int) side {
	o := f.o
	attack := unsure
	switch {
	case seat == o.Seat:
		return ally
	case seat == o.Taker || seat == o.Partner:
		attack = ally // on the taker's side
	case o.Players < 5, o.Partner >= 0, o.TakerAlone, !f.known.Seats[seat].Can.Has(o.Called):
		attack = foe
	}
	if attack == unsure || !f.defender() {
		return attack
	}
	return ally + foe - attack // a defender sees it the other way round
}

// beats tells whether c, played after best, takes the lead of the trick.
func beats(c, best tarot.Card) bool {
	return !c.IsExcuse() && (best == tarot.NoCard || c > best && (c.IsTrump() || c.Suit() == best.Suit()))
}

// canTake is false only if it is certain that a player cannot beat this card.
func (f *facts) canTake(seat int, card tarot.Card, led tarot.Suit) bool {
	s := &f.known.Seats[seat]
	trumps := s.Can.OfSuit(tarot.Trumps)
	if card.IsTrump() {
		trumps = trumps.Intersect(tarot.TrumpsAbove(card.Rank()))
	}
	if led == tarot.Trumps {
		return !trumps.IsEmpty()
	}
	if !trumps.IsEmpty() && s.Must.OfSuit(led).IsEmpty() {
		return true // may have no card of the suit, and ruff
	}
	return !card.IsTrump() && !above(card, s.Can).IsEmpty()
}

// above keeps the cards of a set that are of the same suit as c, and higher.
func above(c tarot.Card, set tarot.CardSet) (higher tarot.CardSet) {
	for rest := set.OfSuit(c.Suit()); !rest.IsEmpty(); {
		if x := rest.Pop(); x > c {
			higher.Add(x)
		}
	}
	return higher
}

// after tells what is certain about the trick if I play c.
func (f *facts) after(c tarot.Card) outcome {
	card, led, holder := f.best, f.led, ally
	if f.holder >= 0 {
		holder = f.sides[f.holder]
	}
	if led == tarot.ExcuseSuit && !c.IsExcuse() {
		led = c.Suit()
	}
	if beats(c, card) {
		card, holder = c, ally
	}
	if card == tarot.NoCard || holder == unsure {
		return open
	}
	for _, s := range f.later {
		if f.sides[s] != holder && f.canTake(s, card, led) {
			return open
		}
	}
	if holder == ally {
		return ours
	}
	return lost
}

// takes is true if c would be winning the trick once played.
func (f *facts) takes(c tarot.Card) bool { return beats(c, f.best) }

// threat returns a player to come, not on my side for sure, who could beat a card
// that I play now. -1 if there is none. Opponents are named first.
func (f *facts) threat(c tarot.Card) int {
	led := f.led
	if led == tarot.ExcuseSuit {
		led = c.Suit()
	}
	found := -1
	for _, s := range f.later {
		if f.sides[s] == ally || !f.canTake(s, c, led) {
			continue
		}
		if f.sides[s] == foe {
			return s
		}
		if found < 0 {
			found = s
		}
	}
	return found
}

// helper returns a sure partner to come who could take the trick from the card
// that wins it now, or -1.
func (f *facts) helper() int {
	for _, s := range f.later {
		if f.sides[s] == ally && f.holder >= 0 && f.canTake(s, f.best, f.led) {
			return s
		}
	}
	return -1
}

// trumpsOut returns the trumps that nobody has seen yet.
func (f *facts) trumpsOut() tarot.CardSet { return f.out.OfSuit(tarot.Trumps) }

// foesMayRuff is true if somebody who is not surely a partner may have trumps.
func (f *facts) foesMayRuff() bool {
	for s := range f.o.Players {
		if f.sides[s] != ally && !f.known.Seats[s].Can.OfSuit(tarot.Trumps).IsEmpty() {
			return true
		}
	}
	return false
}

// ruffer returns a player to come, not on my side, who has shown to be out of a
// suit and may still have trumps, or -1.
func (f *facts) ruffer(suit tarot.Suit) int {
	for _, s := range f.later {
		k := &f.known.Seats[s]
		if f.sides[s] != ally && k.Void[suit] && !k.Can.OfSuit(tarot.Trumps).IsEmpty() {
			return s
		}
	}
	return -1
}

// opener returns who led a suit first, or -1.
func (f *facts) opener(suit tarot.Suit) int {
	for _, t := range f.o.Tricks {
		for _, p := range t.Plays {
			if p.Card.IsExcuse() {
				continue
			}
			if p.Card.Suit() == suit {
				return p.Seat
			}
			break
		}
	}
	return -1
}

// sweeping is true while no opponent has won a trick: the side that makes them all
// keeps the Excuse for the very last one.
func (f *facts) sweeping() bool {
	for _, t := range f.o.Tricks {
		if t.Winner >= 0 && f.sides[t.Winner] != ally {
			return false
		}
	}
	return true
}
