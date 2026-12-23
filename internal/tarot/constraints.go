package tarot

// SeatFacts is what an attentive player can be certain of about one hand.
type SeatFacts struct {
	Count int     `json:"count"` // number of cards held
	Must  CardSet `json:"must"`  // cards certainly in this hand
	Can   CardSet `json:"can"`   // cards possibly in this hand (includes Must)
	// Void[suit] is true when the hand certainly has no card of that suit
	// (index with Spades..Trumps).
	Void [5]bool `json:"void"`
	// MaxTrump: the hand certainly has no trump higher than this. 21 means
	// that nothing is known, 0 that it has no trump at all.
	MaxTrump int `json:"maxTrump"`
}

// Constraints gathers all the facts deduced from the cards played, the dog, the
// handfuls and the call. A simulation should only imagine hands that respect
// them: the Unseen cards go to the other seats and to the hidden pile.
type Constraints struct {
	Seats  [MaxPlayers]SeatFacts `json:"seats"` // the observer's own seat is exact
	Unseen CardSet               `json:"unseen"`
	// HiddenCount unseen cards are in nobody's hand (hidden dog, or secret part
	// of the discard); they can only be among HiddenCan.
	HiddenCount int     `json:"hiddenCount"`
	HiddenCan   CardSet `json:"hiddenCan"`
}

// Constraints deduces everything that is certain about the hidden cards, from
// public information and the player's own cards only.
func (o *Observation) Constraints() Constraints {
	c := Constraints{Unseen: o.Unseen()}
	for s := range o.Players {
		c.Seats[s] = SeatFacts{Count: o.Counts[s], Can: c.Unseen, MaxTrump: 21}
	}
	for i := range o.Tricks {
		c.learnFromTrick(o.Tricks[i].Plays)
	}
	c.learnFromTrick(o.Trick.Plays)
	c.applyVoids(o.Players)
	c.learnFromPoignees(o)
	if o.Taker >= 0 {
		c.learnFromTaker(o)
	}
	c.hiddenPile(o)

	me := &c.Seats[o.Seat]
	me.Must, me.Can = o.Hand, o.Hand
	for suit := Spades; suit <= Trumps; suit++ {
		me.Void[suit] = o.Hand.OfSuit(suit).IsEmpty()
	}
	me.MaxTrump = o.Hand.OfSuit(Trumps).Highest().rankOrZero()
	return c
}

// rankOrZero is Rank, with 0 for NoCard.
func (c Card) rankOrZero() int {
	if c == NoCard {
		return 0
	}
	return c.Rank()
}

// learnFromTrick notes who could not follow, ruff or go over.
func (c *Constraints) learnFromTrick(plays []Play) {
	led, highest := ExcuseSuit, 0
	for _, p := range plays {
		if p.Card.IsExcuse() {
			continue // always allowed: it proves nothing
		}
		suit, f := p.Card.Suit(), &c.Seats[p.Seat]
		if led == ExcuseSuit {
			led = suit
		} else {
			if suit != led {
				f.Void[led] = true
				if suit != Trumps {
					f.Void[Trumps] = true // would have had to ruff
				}
			}
			if suit == Trumps && p.Card.Rank() < highest {
				f.MaxTrump = min(f.MaxTrump, highest) // could not go over
			}
		}
		if suit == Trumps {
			highest = max(highest, p.Card.Rank())
		}
	}
}

// applyVoids removes from Can the cards excluded by the voids and MaxTrump.
func (c *Constraints) applyVoids(players int) {
	for s := range players {
		f := &c.Seats[s]
		if f.Void[Trumps] {
			f.MaxTrump = 0
		}
		f.Can = f.Can.Minus(TrumpsAbove(f.MaxTrump))
		for suit := Spades; suit <= Trumps; suit++ {
			if f.Void[suit] {
				f.Can = f.Can.Minus(SuitCards(suit))
			}
		}
	}
}

// locate notes that some cards, if still unseen, are in one precise hand.
func (c *Constraints) locate(o *Observation, seat int, cards CardSet) {
	cards = cards.Intersect(c.Unseen)
	for s := range o.Players {
		if s == seat {
			c.Seats[s].Must = c.Seats[s].Must.Union(cards)
		} else {
			c.Seats[s].Can = c.Seats[s].Can.Minus(cards)
		}
	}
}

// exclude notes that a hand contains none of these cards.
func (c *Constraints) exclude(seat int, cards CardSet) {
	c.Seats[seat].Can = c.Seats[seat].Can.Minus(cards)
}

// learnFromPoignees uses the handfuls: the cards shown are in that hand until
// they are played, and showing the Excuse proves there is no other trump.
func (c *Constraints) learnFromPoignees(o *Observation) {
	for _, p := range o.Poignees {
		shown := SetOf(p.Cards...)
		c.locate(o, p.Seat, shown)
		if shown.Has(Excuse) {
			c.exclude(p.Seat, SuitCards(Trumps).Minus(shown))
		}
	}
}

// learnFromTaker uses the dog, the discard and the rank of the called card.
func (c *Constraints) learnFromTaker(o *Observation) {
	kings := fourOfRank(King)
	if o.Called != NoCard && o.Called.Rank() < King {
		// Calling a queen is only allowed with the four kings, a knight with
		// the four queens as well, and so on. Kings cannot be discarded, but
		// queens and knights can: those are only excluded from other hands.
		c.locate(o, o.Taker, kings)
		for rank := Queen; rank > o.Called.Rank(); rank-- {
			if o.Contract.ShowsDog() {
				c.onlyTaker(o, fourOfRank(rank))
			} else {
				c.locate(o, o.Taker, fourOfRank(rank)) // there is no discard
			}
		}
	}
	if !o.DogShown {
		return
	}
	c.onlyTaker(o, o.Dog)
	if !o.Discarded {
		c.locate(o, o.Taker, o.Dog)
		return
	}
	// The discard cannot hide a king, an oudler or a trump that was not shown.
	c.locate(o, o.Taker, o.Dog.Minus(ordinaryCards(o.Dog)))
	if !o.DiscardedTrumps.IsEmpty() {
		// Trumps were discarded for lack of ordinary cards: none is left.
		c.exclude(o.Taker, ordinaryCards(AllCards()))
	}
}

// onlyTaker notes that no other player can hold these cards.
func (c *Constraints) onlyTaker(o *Observation, cards CardSet) {
	for s := range o.Players {
		if s != o.Taker {
			c.exclude(s, cards)
		}
	}
}

// hiddenPile works out how many unseen cards are in nobody's hand, and which.
func (c *Constraints) hiddenPile(o *Observation) {
	c.HiddenCount = c.Unseen.Len()
	for s, n := range o.Counts {
		if s != o.Seat {
			c.HiddenCount -= n
		}
	}
	if c.HiddenCount == 0 {
		return
	}
	c.HiddenCan = c.Unseen
	if o.Discarded {
		c.HiddenCan = ordinaryCards(c.Unseen)
	}
	for s := range o.Players {
		c.HiddenCan = c.HiddenCan.Minus(c.Seats[s].Must)
	}
}
