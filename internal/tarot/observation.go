package tarot

import "fmt"

// Observation is everything one player may legally know at a given moment. It
// is the only thing the computer players and the coach receive, so they cannot
// cheat: no field holds, or lets one work out, a card the player should not
// know. It is a copy: modifying it does not change the deal.
type Observation struct {
	Players int   `json:"players"`
	Seat    int   `json:"seat"` // the player this observation belongs to
	Dealer  int   `json:"dealer"`
	Phase   Phase `json:"phase"`
	Turn    int   `json:"turn"` // -1 if nobody has to act

	Hand   CardSet `json:"hand"`   // own cards; includes the dog while discarding
	Counts []int   `json:"counts"` // number of cards held by each seat

	Bids       []BidEntry `json:"bids"`
	Taker      int        `json:"taker"`    // -1 before the end of the bidding
	Contract   Bid        `json:"contract"` // Pass before the end of the bidding
	Called     Card       `json:"called"`   // NoCard if there is none
	Partner    int        `json:"partner"`  // -1 while unknown to this player, or if none
	IAmPartner bool       `json:"iAmPartner"`
	// TakerAlone is true when this player knows for sure that the taker has no
	// partner: always with 3 or 4 players, sometimes with 5.
	TakerAlone bool `json:"takerAlone"`

	DogShown        bool    `json:"dogShown"`
	Dog             CardSet `json:"dog"`             // empty unless DogShown
	Discard         CardSet `json:"discard"`         // empty unless this player is the taker
	DiscardedTrumps CardSet `json:"discardedTrumps"` // shown to everybody
	Discarded       bool    `json:"discarded"`       // the taker has made the discard

	Tricks   []Trick        `json:"tricks"` // finished tricks
	Trick    Trick          `json:"trick"`  // trick on the table; Winner = winning so far, or -1
	Poignees []ShownPoignee `json:"poignees"`
	Chelem   bool           `json:"chelem"` // a slam was announced

	// What this player may do now. All empty when it is not their turn.
	LegalBids         []Bid     `json:"legalBids"`
	Callable          []Card    `json:"callable"`
	DiscardCount      int       `json:"discardCount"`
	DiscardChoices    CardSet   `json:"discardChoices"`
	TrumpsToDiscard   int       `json:"trumpsToDiscard"` // trumps that must be part of the discard
	LegalCards        CardSet   `json:"legalCards"`
	AvailablePoignees []Poignee `json:"availablePoignees"`
}

// Observe returns what the player at the given seat may know. The seat must
// exist (anything else is a programming error and panics): beware of Turn() == -1.
func (d *Deal) Observe(seat int) Observation {
	if !d.hasSeat(seat) {
		panic(fmt.Sprintf("tarot: Observe of seat %d with %d players", seat, d.Players()))
	}
	o := Observation{
		Players: d.Players(), Seat: seat, Dealer: d.dealer, Phase: d.phase, Turn: d.turn,
		Hand: d.hands[seat], Counts: make([]int, d.Players()),
		Bids: d.Bids(), Taker: d.taker, Contract: d.contract, Called: d.called, Partner: -1,
		DogShown: d.DogShown(), DiscardedTrumps: d.DiscardedTrumps(),
		Tricks: d.Tricks(), Trick: d.CurrentTrick(), Poignees: d.ShownPoignees(), Chelem: d.chelem,
	}
	for s := range o.Counts {
		o.Counts[s] = d.hands[s].Len()
	}
	if o.DogShown {
		o.Dog = d.dog
		o.Discarded = d.phase != Discarding
	}
	if seat == d.taker {
		o.Discard = d.discard
	}
	d.observeSides(&o)
	if d.turn == seat {
		d.observeActions(&o)
	}
	return o
}

// observeSides fills in what the player knows about who plays with whom.
func (d *Deal) observeSides(o *Observation) {
	if d.taker < 0 || d.phase == Calling {
		return
	}
	// The partner knows it from the call; the taker knows when they are alone.
	o.IAmPartner = o.Seat == d.partner
	if d.calledSeen || o.IAmPartner {
		o.Partner = d.partner
	}
	ownsCalled := o.Seat == d.taker && d.called != NoCard && d.dealt[o.Seat].Has(d.called)
	o.TakerAlone = d.partner < 0 && (d.SidesKnown() || ownsCalled)
}

// observeActions fills in the choices offered to the player whose turn it is.
func (d *Deal) observeActions(o *Observation) {
	o.LegalBids = d.LegalBids()
	o.Callable = d.CallableCards()
	switch d.phase {
	case Discarding:
		o.DiscardCount = d.rules.DogSize()
		o.DiscardChoices = SetOf(d.DiscardChoices()...)
		o.TrumpsToDiscard = d.trumpsNeeded()
	case Playing:
		o.LegalCards = LegalPlays(o.Hand, d.trick.Plays, d.leadBan())
		o.AvailablePoignees = d.AvailablePoignees(o.Seat)
	}
}

// Rules returns the sizes that go with the number of players.
func (o *Observation) Rules() Rules { return Rules{Players: o.Players} }

// LeadBan returns the value to give to LegalPlays and WhyBlocked: the called
// card during the first trick with five players, NoCard afterwards.
func (o *Observation) LeadBan() Card {
	if len(o.Tricks) == 0 {
		return o.Called
	}
	return NoCard
}

// Played returns every card put on the table so far, current trick included.
func (o *Observation) Played() CardSet {
	var s CardSet
	for _, t := range o.Tricks {
		for _, p := range t.Plays {
			s.Add(p.Card)
		}
	}
	for _, p := range o.Trick.Plays {
		s.Add(p.Card)
	}
	return s
}

// Unseen returns the cards whose place this player does not see: they are in
// the other hands, in a hidden dog or in the taker's secret discard.
func (o *Observation) Unseen() CardSet {
	return AllCards().Minus(o.Played()).Minus(o.Hand).Minus(o.Discard).Minus(o.DiscardedTrumps)
}

// VisiblePoints counts the finished tricks (and the taker's own discard) the
// way this player can. While the partner is unknown to them, the partner's
// tricks are counted with the defence. The secret dog or discard is in neither
// total.
func (o *Observation) VisiblePoints() (attack, defence Half, attackOudlers CardSet) {
	t := newTally(attackOf(o.Taker, o.Partner), o.Rules().HandSize(), o.Contract,
		o.Discard.Union(o.DiscardedTrumps))
	seen := t.points
	for _, trick := range o.Tricks {
		t.add(trick.Plays)
		for _, p := range trick.Plays {
			seen += p.Card.Value()
		}
	}
	attack, attackOudlers = t.settled()
	return attack, seen - attack, attackOudlers
}
