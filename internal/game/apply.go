package game

import "tarot/internal/tarot"

// The apply functions perform one action on the deal, for the human and the
// computer alike, and describe what happened. On error nothing has changed.

// applyBid records a bid, and what follows from the last one.
func (m *Match) applyBid(seat int, b tarot.Bid) ([]Event, error) {
	d := m.deal
	if err := d.Bid(seat, b); err != nil {
		return nil, err
	}
	events := []Event{{Type: evBid, Seat: ptr(seat), Bid: b.String()}}
	switch {
	case d.AllPassed():
		events = append(events, Event{Type: evAllPass})
	case d.Taker() >= 0:
		events = append(events, Event{Type: evContract, Seat: ptr(d.Taker()), Bid: d.Contract().String()})
		events = append(events, m.revealDog()...)
	}
	return events, nil
}

// revealDog turns the dog face up if the deal has just reached the discard.
func (m *Match) revealDog() []Event {
	if m.deal.Phase() != tarot.Discarding {
		return nil
	}
	m.dogPending = true
	return []Event{{Type: evDogReveal, Cards: m.deal.Dog().Display()}}
}

// applyCall records the card called with five players.
func (m *Match) applyCall(seat int, c tarot.Card) ([]Event, error) {
	if err := m.deal.Call(seat, c); err != nil {
		return nil, err
	}
	events := []Event{{Type: evCall, Seat: ptr(seat), Card: ptr(c)}}
	return append(events, m.revealDog()...), nil
}

// applyDiscard records the taker's discard. Only its trumps are public.
func (m *Match) applyDiscard(seat int, cards []tarot.Card, chelem bool) ([]Event, error) {
	d := m.deal
	if err := d.Discard(seat, cards, chelem); err != nil {
		return nil, err
	}
	trumps := d.DiscardedTrumps().Display()
	events := []Event{{Type: evDiscardDone, Seat: ptr(seat), Trumps: &trumps}}
	if chelem {
		events = append(events, seatEvent(evChelem, seat))
	}
	return events, nil
}

// applyAnnounce records the taker's answer about a slam without a discard.
func (m *Match) applyAnnounce(seat int, chelem bool) ([]Event, error) {
	if err := m.deal.Announce(seat, chelem); err != nil {
		return nil, err
	}
	if !chelem {
		return nil, nil
	}
	return []Event{seatEvent(evChelem, seat)}, nil
}

// publicPartner is true once everybody knows who the partner is.
func (m *Match) publicPartner() bool { return m.deal.SidesKnown() && m.deal.Partner() >= 0 }

// applyPlay puts a card on the table, with its handful if any.
func (m *Match) applyPlay(seat int, c tarot.Card, p tarot.Poignee) ([]Event, error) {
	d := m.deal
	known := m.publicPartner()
	if err := d.Play(seat, c, p); err != nil {
		return nil, err
	}
	var events []Event
	if p != tarot.NoPoignee {
		shown := d.ShownPoignees()
		events = append(events, Event{Type: evPoignee, Seat: ptr(seat), Level: string(p),
			Cards: shown[len(shown)-1].Cards})
	}
	events = append(events, Event{Type: evPlay, Seat: ptr(seat), Card: ptr(c)})
	if !known && m.publicPartner() {
		events = append(events, seatEvent(evPartnerRevealed, d.Partner()))
	}
	return events, nil
}
