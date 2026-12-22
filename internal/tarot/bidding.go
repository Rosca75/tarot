package tarot

// expect checks that the deal is in the given phase and that it is this
// player's turn. Every action starts with it.
func (d *Deal) expect(phase Phase, seat int) error {
	if d.phase != phase || d.Over() {
		return ruleErr(ErrWrongPhase)
	}
	if d.turn != seat {
		return ruleErr(ErrNotYourTurn)
	}
	return nil
}

// highestBid returns the best bid so far (Pass if there is none).
func (d *Deal) highestBid() Bid {
	best := Pass
	for _, b := range d.bids {
		best = max(best, b.Bid)
	}
	return best
}

// LegalBids returns what the current player may say: Pass, then every bid
// strictly higher than the best one. Nil if nobody has to bid.
func (d *Deal) LegalBids() []Bid {
	if d.phase != Bidding || d.Over() {
		return nil
	}
	legal := []Bid{Pass}
	for b := d.highestBid() + 1; b <= GardeContre; b++ {
		legal = append(legal, b)
	}
	return legal
}

// Bid records the bid of a player. After the last one, the best bidder becomes
// the taker; if everybody passed, AllPassed becomes true.
func (d *Deal) Bid(seat int, b Bid) error {
	if err := d.expect(Bidding, seat); err != nil {
		return err
	}
	if !b.Valid() || (b != Pass && b <= d.highestBid()) {
		return ruleErr(ErrBidTooLow)
	}
	d.bids = append(d.bids, BidEntry{Seat: seat, Bid: b})
	if len(d.bids) < d.Players() && b != GardeContre {
		d.turn = (seat + 1) % d.Players()
		return nil
	}
	d.endBidding()
	return nil
}

// endBidding finds the taker and moves to the next step.
func (d *Deal) endBidding() {
	d.contract = d.highestBid()
	if d.contract == Pass {
		d.allPassed, d.turn = true, -1
		return
	}
	for _, b := range d.bids {
		if b.Bid == d.contract {
			d.taker = b.Seat
		}
	}
	d.turn = d.taker
	if d.Players() == 5 {
		d.phase = Calling
		return
	}
	d.openDog()
}

// CallableCards returns the cards the taker may call (five players): the four
// kings, or the four queens if they hold all the kings, and so on. The taker
// may call a card of their own. Nil outside the Calling phase.
func (d *Deal) CallableCards() []Card {
	if d.phase != Calling {
		return nil
	}
	hand := d.hands[d.taker]
	for rank := King; rank >= Jack; rank-- {
		if four := fourOfRank(rank); rank == Jack || !hand.Contains(four) {
			return four.Cards()
		}
	}
	return nil // never reached: the loop always returns at Jack
}

// fourOfRank returns the four suit cards of a given rank.
func fourOfRank(rank int) CardSet {
	var s CardSet
	for suit := Spades; suit <= Clubs; suit++ {
		s.Add(NewCard(suit, rank))
	}
	return s
}

// Call names the partner's card. The partner stays secret until that card is
// seen; there is none if the card is in the taker's hand or in the dog.
func (d *Deal) Call(seat int, c Card) error {
	if err := d.expect(Calling, seat); err != nil {
		return err
	}
	if !SetOf(d.CallableCards()...).Has(c) {
		return ruleErr(ErrCardNotCallable)
	}
	d.called = c
	for s := range d.Players() {
		if s != d.taker && d.hands[s].Has(c) {
			d.partner = s
		}
	}
	d.openDog()
	return nil
}

// openDog is the step after the bidding (and the call). With a Petite or a
// Garde the dog is shown and joins the taker's hand. Otherwise it stays hidden
// and the taker only has to say whether they announce a slam.
func (d *Deal) openDog() {
	if !d.contract.ShowsDog() {
		d.phase = Announcing
		return
	}
	d.phase = Discarding
	d.hands[d.taker] = d.hands[d.taker].Union(d.dog)
	if d.called != NoCard && d.dog.Has(d.called) {
		d.calledSeen = true // everybody sees that the taker plays alone
	}
}

// ordinaryCards keeps the cards that may always be discarded: no trump, no
// oudler, no king.
func ordinaryCards(hand CardSet) CardSet {
	return hand.Minus(SuitCards(Trumps)).Minus(SetOf(Excuse)).Minus(fourOfRank(King))
}

// trumpsNeeded is the number of trumps the taker is forced to discard because
// there are not enough ordinary cards. Nearly always 0.
func (d *Deal) trumpsNeeded() int {
	return max(0, d.rules.DogSize()-ordinaryCards(d.hands[d.taker]).Len())
}

// DiscardChoices returns the cards the taker may put in the discard. Trumps
// (never the oudlers) are listed only when some are needed; in that case the
// ordinary cards must all go. Nil outside the Discarding phase.
func (d *Deal) DiscardChoices() []Card {
	if d.phase != Discarding {
		return nil
	}
	hand := d.hands[d.taker]
	choices := ordinaryCards(hand)
	if d.trumpsNeeded() > 0 {
		choices = choices.Union(hand.OfSuit(Trumps).Minus(SetOf(Petit, TwentyOne)))
	}
	return choices.Cards()
}

// checkDiscard returns the reason why a discard is refused, or "".
func (d *Deal) checkDiscard(cards []Card) string {
	hand, set := d.hands[d.taker], SetOf(cards...)
	if !hand.Contains(set) {
		return ErrCardNotInHand
	}
	if len(cards) != d.rules.DogSize() || set.Len() != len(cards) {
		return ErrBadDiscardCount // wrong number, or the same card twice
	}
	if !set.Intersect(fourOfRank(King)).IsEmpty() {
		return ErrCannotDiscardKing
	}
	if !set.Intersect(SetOf(Petit, TwentyOne, Excuse)).IsEmpty() {
		return ErrCannotDiscardOudler
	}
	if set.OfSuit(Trumps).Len() > d.trumpsNeeded() {
		return ErrTrumpDiscardNotNeeded
	}
	return ""
}

// Discard puts cards aside after taking the dog; chelem announces a slam.
func (d *Deal) Discard(seat int, cards []Card, chelem bool) error {
	if err := d.expect(Discarding, seat); err != nil {
		return err
	}
	if code := d.checkDiscard(cards); code != "" {
		return ruleErr(code)
	}
	d.discard = SetOf(cards...)
	d.hands[seat] = d.hands[seat].Minus(d.discard)
	d.startPlay(chelem)
	return nil
}

// Announce is the taker's answer to "do you announce a slam?" with a Garde
// sans or a Garde contre, where there is no discard.
func (d *Deal) Announce(seat int, chelem bool) error {
	if err := d.expect(Announcing, seat); err != nil {
		return err
	}
	d.startPlay(chelem)
	return nil
}

// startPlay opens the first trick. The player after the dealer leads, unless a
// slam is announced: then the taker does.
func (d *Deal) startPlay(chelem bool) {
	d.chelem = chelem
	d.phase = Playing
	d.turn = (d.dealer + 1) % d.Players()
	if chelem {
		d.turn = d.taker
	}
	d.tricks = make([]Trick, 0, d.rules.HandSize())
	d.newTrick(d.turn)
}

// newTrick clears the table for a trick opened by the given seat.
func (d *Deal) newTrick(leader int) {
	d.trick = Trick{Leader: leader, Plays: make([]Play, 0, d.Players()), Winner: -1}
}
