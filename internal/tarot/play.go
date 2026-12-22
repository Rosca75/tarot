package tarot

// leadBan returns the called card while its suit may not be led (first trick
// with five players), or NoCard.
func (d *Deal) leadBan() Card {
	if len(d.tricks) == 0 {
		return d.called
	}
	return NoCard
}

// LegalCards returns the cards the current player may play, or nil if the deal
// is not waiting for a card.
func (d *Deal) LegalCards() []Card {
	if d.phase != Playing {
		return nil
	}
	return LegalPlays(d.hands[d.turn], d.trick.Plays, d.leadBan()).Cards()
}

// BlockedCards tells, for each card the current player holds but may not play,
// the RuleError code that explains why. Empty if every card is legal.
func (d *Deal) BlockedCards() map[Card]string {
	blocked := map[Card]string{}
	if d.phase != Playing {
		return blocked
	}
	hand := d.hands[d.turn]
	for rest := hand; !rest.IsEmpty(); {
		c := rest.Pop()
		if why := WhyBlocked(hand, d.trick.Plays, d.leadBan(), c); why != "" {
			blocked[c] = why
		}
	}
	return blocked
}

// BlockedReason sums up BlockedCards in one code for the interface, or "" if
// every card is legal. When both suit cards and low trumps are refused, the
// duty to overtrump is the one worth explaining.
func (d *Deal) BlockedReason() string {
	reason := ""
	for _, why := range d.BlockedCards() {
		if why == ErrMustOvertrump {
			return why
		}
		reason = why // apart from mustOvertrump, all cards share one reason
	}
	return reason
}

// hasPlayed tells whether a player has already put a card on the table.
func (d *Deal) hasPlayed(seat int) bool {
	if len(d.tricks) > 0 {
		return true
	}
	for _, p := range d.trick.Plays {
		if p.Seat == seat {
			return true
		}
	}
	return false
}

// AvailablePoignees returns the handfuls the player may declare right now,
// i.e. when about to play their first card. The Excuse can stand for a missing
// trump. Nil if there is none.
func (d *Deal) AvailablePoignees(seat int) []Poignee {
	if d.phase != Playing || d.turn != seat || d.hasPlayed(seat) {
		return nil
	}
	count := d.hands[seat].OfSuit(Trumps).Len() + d.hands[seat].OfSuit(ExcuseSuit).Len()
	var list []Poignee
	for _, p := range [...]Poignee{SimplePoignee, DoublePoignee, TriplePoignee} {
		if count >= d.rules.PoigneeSize(p) {
			list = append(list, p)
		}
	}
	return list
}

// PoigneeCards returns the cards shown for a handful of the given size. A
// player with more trumps than needed keeps secret first the Petit, then the
// highest ones. The Excuse is shown only when a trump is missing. The list is
// shorter than size if the hand does not hold enough cards.
func PoigneeCards(hand CardSet, size int) []Card {
	shown := hand.OfSuit(Trumps)
	if shown.Len() < size {
		shown = shown.Union(hand.OfSuit(ExcuseSuit))
	} else if shown.Len() > size {
		shown.Remove(Petit)
	}
	for shown.Len() > size {
		shown.Remove(shown.Highest())
	}
	return shown.Cards()
}

// Play puts a card on the table, after declaring a handful if p is not empty
// (only possible with the player's first card).
func (d *Deal) Play(seat int, c Card, p Poignee) error {
	if err := d.expect(Playing, seat); err != nil {
		return err
	}
	hand := d.hands[seat]
	if why := WhyBlocked(hand, d.trick.Plays, d.leadBan(), c); why != "" {
		return ruleErr(why)
	}
	if p != NoPoignee {
		if !d.canShow(seat, p) {
			return ruleErr(ErrPoigneeNotAvailable)
		}
		cards := PoigneeCards(hand, d.rules.PoigneeSize(p))
		d.poignees = append(d.poignees, ShownPoignee{Seat: seat, Level: p, Cards: cards})
	}
	d.hands[seat].Remove(c)
	d.trick.Plays = append(d.trick.Plays, Play{Seat: seat, Card: c})
	if c == d.called {
		d.calledSeen = true
	}
	d.turn = (seat + 1) % d.Players()
	if len(d.trick.Plays) == d.Players() {
		d.phase, d.turn = TrickDone, -1
		if d.hands[seat].IsEmpty() {
			d.calledSeen = true // no card left: if still unseen, it is in the dog
		}
	}
	return nil
}

// canShow tells whether the handful p is among those available.
func (d *Deal) canShow(seat int, p Poignee) bool {
	for _, a := range d.AvailablePoignees(seat) {
		if a == p {
			return true
		}
	}
	return false
}

// TrickResult describes a trick that has just been collected. Everything in it
// is public: with five players, nothing hints at a partner who is still secret.
type TrickResult struct {
	Number int    `json:"number"` // 1 for the first trick
	Leader int    `json:"leader"`
	Winner int    `json:"winner"`
	Plays  []Play `json:"plays"`
	Points Half   `json:"points"` // value of the cards of the trick
	// ExcuseKeptBy is the player who keeps the Excuse they played in a trick
	// won by somebody else, or -1.
	ExcuseKeptBy int `json:"excuseKeptBy"`
	// PetitLostBy is the player who lost the Petit to the other side, or -1.
	// With five players it stays -1 as long as the sides are not public.
	PetitLostBy int `json:"petitLostBy"`
	// PetitAuBout is the seat that wins the bonus of the Petit in the last
	// trick, or -1.
	PetitAuBout int  `json:"petitAuBout"`
	Last        bool `json:"last"`
}

// CollectTrick gives the finished trick to its winner, who leads the next one.
// After the last trick, the deal is scored.
func (d *Deal) CollectTrick() (TrickResult, error) {
	if d.phase != TrickDone {
		return TrickResult{}, ruleErr(ErrWrongPhase)
	}
	t := d.tally(d.partner) // everything won before this trick
	d.trick.Winner = t.add(d.trick.Plays)
	d.tricks = append(d.tricks, d.trick)
	res := d.describeTrick(d.trick, t)
	if res.Last {
		d.phase, d.turn = Scored, -1
		d.result = d.score(t)
		d.trick = Trick{Leader: -1, Winner: -1}
		return res, nil
	}
	d.phase, d.turn = Playing, d.trick.Winner
	d.newTrick(d.turn)
	return res, nil
}

// describeTrick fills the TrickResult of the trick just added to the tally.
func (d *Deal) describeTrick(trick Trick, t tally) TrickResult {
	res := TrickResult{
		Number: len(d.tricks), Leader: trick.Leader, Winner: trick.Winner,
		Plays:        append([]Play{}, trick.Plays...),
		ExcuseKeptBy: -1, PetitLostBy: -1, PetitAuBout: -1,
		Last: t.done == t.total,
	}
	for _, p := range trick.Plays {
		res.Points += p.Card.Value()
		if p.Seat == trick.Winner {
			continue
		}
		if p.Card == Excuse && !res.Last {
			res.ExcuseKeptBy = p.Seat
		}
		if p.Card == Petit && d.SidesKnown() && t.attack.has(p.Seat) != t.attack.has(trick.Winner) {
			res.PetitLostBy = p.Seat
		}
	}
	if res.Last && t.petitAuBout() != 0 {
		res.PetitAuBout = t.petitWinner
	}
	return res
}
