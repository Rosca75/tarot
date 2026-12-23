package game

import (
	"slices"

	"tarot/internal/tarot"
)

// emptyView is a view with nothing in it (and no nil list): there is no game.
func emptyView() View {
	return View{
		Phase: phaseNone, Awaiting: AwaitNone, Turn: -1, Taker: -1, Partner: -1,
		Seats: []SeatView{}, Hand: []tarot.Card{}, LegalCards: []tarot.Card{},
		LegalBids: []string{}, Callable: []tarot.Card{}, Poignees: []string{},
		Dog:         DogView{Location: "none"},
		Trick:       TrickView{Leader: -1, Winning: -1, Plays: []tarot.Play{}},
		HistoryList: []HistoryEntry{},
	}
}

// View builds what the human may see. It is a fresh copy: the caller may keep
// or modify it.
func (m *Match) View() View {
	v := emptyView()
	v.GameID, v.Config, v.Version = m.id, m.cfg, m.version
	v.Awaiting, v.Dealer = m.Awaiting(), m.firstDeal
	for _, h := range m.history {
		h.Scores = slices.Clone(h.Scores)
		v.HistoryList = append(v.HistoryList, h)
	}
	for seat, id := range m.characters {
		s := SeatView{Seat: seat, Name: id, Character: id, Role: "unknown", Score: m.scores[seat]}
		if seat == Human {
			s.Name, s.IsHuman = "", true
		}
		v.Seats = append(v.Seats, s)
	}
	if m.over {
		v.Phase = phaseMatchOver
	}
	if m.deal != nil {
		m.viewDeal(&v)
	}
	return v
}

// viewDeal fills in everything that depends on the current deal.
func (m *Match) viewDeal(v *View) {
	d := m.deal
	// The observation is exactly what the human knows: sides come from it.
	o := d.Observe(Human)
	v.Dealer, v.Turn, v.Taker = d.Dealer(), d.Turn(), d.Taker()
	v.Partner, v.IAmPartner = o.Partner, o.IAmPartner
	v.DealNumber = len(m.history) + 1
	switch {
	case m.over:
		v.DealNumber = len(m.history)
	case d.Cancelled() || d.AllPassed():
		v.Phase = phaseCancelled
	default:
		v.Phase = string(d.Phase())
		if d.Phase() == tarot.Scored {
			v.DealNumber = len(m.history)
		}
	}
	m.viewHand(v, o)
	m.viewSeats(v, o)
	m.viewContract(v, o)
	m.viewDog(v)
	m.viewTrick(v)
	m.viewChoices(v)
	v.Result = d.Result()
	if m.cfg.Coach {
		v.Coach = m.viewCoach(o)
	}
}

// dogNotTaken tells whether the engine already counts the dog in the taker's
// hand while the interface is still showing it on the table.
func (m *Match) dogNotTaken(seat int) bool { return m.dogPending && seat == m.deal.Taker() }

// viewHand lists the human's cards in display order.
func (m *Match) viewHand(v *View, o tarot.Observation) {
	hand := o.Hand
	if m.dogNotTaken(Human) {
		hand = hand.Minus(m.deal.Dog())
	}
	v.Hand = hand.Display()
}

// viewSeats fills in what is public about each player.
func (m *Match) viewSeats(v *View, o tarot.Observation) {
	for i := range v.Seats {
		s := &v.Seats[i]
		s.CardCount = o.Counts[i]
		if m.dogNotTaken(i) {
			s.CardCount -= m.deal.Rules().DogSize()
		}
		s.Role = role(i, m.deal, o)
	}
	for _, b := range o.Bids {
		v.Seats[b.Seat].Bid = ptr(b.Bid.String())
	}
	for _, t := range o.Tricks {
		v.Seats[t.Winner].Tricks++
	}
	for _, p := range o.Poignees {
		v.Seats[p.Seat].Poignee = string(p.Level)
	}
}

// role gives the side of a seat as far as the human knows it.
func role(seat int, d *tarot.Deal, o tarot.Observation) string {
	taker := d.Taker()
	switch {
	case taker < 0:
		return "unknown"
	case seat == taker:
		return "taker"
	case seat == o.Partner:
		return "partner"
	case d.SidesKnown() || o.IAmPartner || o.TakerAlone:
		return "defender"
	case seat == Human && d.Phase() != tarot.Calling:
		return "defender" // the human knows they do not hold the called card
	}
	return "unknown"
}

// sidesKnown tells whether the human knows who plays with whom.
func sidesKnown(d *tarot.Deal, o tarot.Observation) bool {
	return d.SidesKnown() || o.IAmPartner || o.TakerAlone
}

// viewContract describes the winning bid, once there is one, and the oudlers
// already won: every player at the table can count them.
func (m *Match) viewContract(v *View, o tarot.Observation) {
	d := m.deal
	if d.Taker() < 0 {
		return
	}
	_, _, won := o.VisiblePoints()
	v.Contract = &ContractView{
		Bid: d.Contract().String(), Taker: d.Taker(), Chelem: d.ChelemAnnounced(),
		Multiplier: d.Contract().Multiplier(), Won: won.Display(), Lost: []tarot.Card{}, Target: tarot.Target(won.Len()),
	}
	if c := d.CalledCard(); c != tarot.NoCard {
		v.Contract.Called = ptr(c)
	}
	if sidesKnown(d, o) {
		var gone tarot.CardSet // the oudlers of the finished tricks
		for _, t := range o.Tricks {
			for _, p := range t.Plays {
				if p.Card.IsOudler() {
					gone.Add(p.Card)
				}
			}
		}
		v.Contract.Lost = gone.Minus(won).Display()
	}
}

// viewDog says where the dog is, and shows it only if everybody has seen it.
func (m *Match) viewDog(v *View) {
	d := m.deal
	v.Dog = DogView{Count: d.Rules().DogSize(), Location: "table"}
	if d.DogShown() {
		v.Dog.Cards = d.Dog().Display()
	}
	if d.Taker() < 0 || d.Phase() == tarot.Calling || m.dogPending {
		return
	}
	v.Dog.Location = "taker"
	if d.Contract() == tarot.GardeContre {
		v.Dog.Location = "defence"
	}
}

// viewTrick fills in the trick on the table and the last one collected.
func (m *Match) viewTrick(v *View) {
	d := m.deal
	done := d.Tricks()
	v.Trick.Total = d.Rules().HandSize()
	if d.Phase() == tarot.Playing || d.Phase() == tarot.TrickDone {
		t := d.CurrentTrick()
		v.Trick.Number, v.Trick.Leader, v.Trick.Winning = len(done)+1, t.Leader, t.Winner
		v.Trick.Plays = t.Plays
	} else if d.Phase() == tarot.Scored {
		v.Trick.Number = len(done)
	}
	if len(done) > 0 {
		last := done[len(done)-1]
		v.LastTrick = &LastTrickView{Leader: last.Leader, Plays: last.Plays, Winner: last.Winner}
	}
}

// viewChoices lists what the human may do right now.
func (m *Match) viewChoices(v *View) {
	d := m.deal
	switch v.Awaiting {
	case AwaitBid:
		for _, b := range d.LegalBids() {
			v.LegalBids = append(v.LegalBids, b.String())
		}
	case AwaitCall:
		v.Callable = d.CallableCards()
	case AwaitDiscard:
		v.Discard = &DiscardView{Count: d.Rules().DogSize(), Allowed: d.DiscardChoices()}
	case AwaitPlay:
		v.LegalCards = tarot.SetOf(d.LegalCards()...).Display()
		if why := d.BlockedReason(); why != "" {
			v.Blocked = &why
		}
		for _, p := range d.AvailablePoignees(Human) {
			v.Poignees = append(v.Poignees, string(p))
		}
	}
}

// viewCoach counts the points and the trumps the way the human can.
func (m *Match) viewCoach(o tarot.Observation) *CoachView {
	d := m.deal
	if d.Taker() < 0 {
		return nil
	}
	c := &CoachView{SidesKnown: sidesKnown(d, o)}
	seen := o.Played().Union(o.DiscardedTrumps).OfSuit(tarot.Trumps)
	c.TrumpsSeen = seen.Display()
	if c.SidesKnown {
		attack, defence, oudlers := o.VisiblePoints()
		c.AttackPoints, c.DefencePoints, c.AttackOudlers = attack, defence, oudlers.Len()
		c.Target = tarot.Target(oudlers.Len())
	}
	return c
}
