package ai

import "tarot/internal/tarot"

// memory is what a player who pays attention remembers of the tricks. It only
// holds public facts, so the same memory serves every seat of a simulated game.
type memory struct {
	seen     tarot.CardSet // cards played, plus the trumps shown in the discard
	shown    tarot.CardSet // cards of the dog that the taker certainly kept
	void     [5]uint8      // by seat: bit s is 1 when the player has no card of suit s
	maxTrump [5]int8       // by seat: they certainly hold no trump above this
	opened   [5]int8       // by suit: how many times it was led
	opener   [5]int8       // by suit: who led it first, -1 if nobody
	tricks   int           // finished tricks
	winners  uint8         // bit s is 1 when seat s has won a trick
	called   bool          // the called card was seen: the sides are public
	gifts    [5]int8       // by seat: points thrown to the taker (+) or to the others (-)
}

// newMemory is the state of mind before the first card.
func newMemory() memory {
	return memory{maxTrump: [5]int8{21, 21, 21, 21, 21}, opener: [5]int8{-1, -1, -1, -1, -1}}
}

// start remembers what the dog and the discard have shown. Kings and trumps cannot
// be discarded (except the trumps that everybody sees), so the taker kept them.
func (m *memory) start(dog, discardedTrumps tarot.CardSet) {
	m.seen = discardedTrumps
	m.shown = dog.Intersect(tarot.SuitCards(tarot.Trumps).Union(fourOf(tarot.King))).Minus(discardedTrumps)
}

// isVoid tells whether a player has shown that they have no card of a suit.
func (m *memory) isVoid(seat int, suit tarot.Suit) bool { return m.void[seat]>>uint(suit)&1 == 1 }

// table sums up the cards already played in the current trick.
type table struct {
	led     tarot.Suit // suit to follow, ExcuseSuit if none yet
	best    tarot.Card // winning card so far, NoCard if none
	winner  int        // who played it, -1 if nobody
	highest int        // highest trump played, 0 if none
	points  int        // value of the cards on the table, in half-points
	petit   int        // who played the Petit, -1 if it is not there
}

// readTable looks at the cards on the table, in the order they were played.
func readTable(trick []tarot.Play) table {
	t := table{led: tarot.ExcuseSuit, best: tarot.NoCard, winner: -1, petit: -1}
	for _, p := range trick {
		t.add(p)
	}
	return t
}

// add puts one more card on the table.
func (t *table) add(p tarot.Play) {
	t.points += int(p.Card.Value())
	if p.Card == tarot.Excuse {
		return
	}
	if p.Card == tarot.Petit {
		t.petit = p.Seat
	}
	suit := p.Card.Suit()
	if t.led == tarot.ExcuseSuit {
		t.led = suit
	}
	if beats(p.Card, t.best) {
		t.best, t.winner = p.Card, p.Seat
	}
	if suit == tarot.Trumps {
		t.highest = max(t.highest, p.Card.Rank())
	}
}

// beats tells whether c, played after best, takes the lead of the trick.
func beats(c, best tarot.Card) bool {
	return best == tarot.NoCard || c > best && (c.IsTrump() || c.Suit() == best.Suit())
}

// note remembers one more card. t is the table before that card.
func (m *memory) note(t *table, p tarot.Play, taker int) {
	m.seen.Add(p.Card)
	m.shown.Remove(p.Card)
	if p.Card == tarot.Excuse {
		return // may be played at any time: it proves nothing
	}
	suit := p.Card.Suit()
	if t.led == tarot.ExcuseSuit {
		m.opened[suit]++
		if m.opener[suit] < 0 {
			m.opener[suit] = int8(p.Seat)
		}
		return
	}
	if suit != t.led {
		m.void[p.Seat] |= 1 << uint(t.led)
		if suit != tarot.Trumps {
			m.void[p.Seat] |= 1 << uint(tarot.Trumps) // would have had to ruff
		}
	}
	if suit == tarot.Trumps && p.Card.Rank() < t.highest {
		m.maxTrump[p.Seat] = min(m.maxTrump[p.Seat], int8(t.highest)) // could not go over
	}
	m.noteGift(t, p, taker)
}

// noteGift keeps the score of who gives good cards to whom. With five players
// it is the best clue to the secret partner.
func (m *memory) noteGift(t *table, p tarot.Play, taker int) {
	if t.winner < 0 || p.Seat == taker || p.Card.IsTrump() || beats(p.Card, t.best) {
		return
	}
	if worth := int8(p.Card.Value()) - 1; t.winner == taker {
		m.gifts[p.Seat] += worth
	} else {
		m.gifts[p.Seat] -= worth
	}
}

// endTrick counts a finished trick.
func (m *memory) endTrick(winner int) {
	m.tricks++
	m.winners |= 1 << winner
}

// recall rebuilds the memory of a player from an observation.
func recall(o *tarot.Observation) memory {
	m := newMemory()
	m.start(o.Dog, o.DiscardedTrumps)
	for i := range o.Tricks {
		m.follow(o, o.Tricks[i].Plays)
		m.endTrick(o.Tricks[i].Winner)
	}
	m.follow(o, o.Trick.Plays)
	m.called = o.Players < 5 || m.seen.Has(o.Called) || o.DogShown && o.Dog.Has(o.Called)
	return m
}

// follow remembers the cards of one trick, complete or not.
func (m *memory) follow(o *tarot.Observation, plays []tarot.Play) {
	t := readTable(nil)
	for _, p := range plays {
		m.note(&t, p, o.Taker)
		t.add(p)
	}
}
