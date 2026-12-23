package game

import (
	"errors"

	"tarot/internal/store"
	"tarot/internal/tarot"
)

// errWrongPhase is the answer to a request that makes no sense at this moment.
var errWrongPhase = &tarot.RuleError{Code: tarot.ErrWrongPhase}

// Advance performs exactly one step that needs no decision from the human:
// dealing, one bid or card of a computer player, taking the dog, or collecting
// a trick (the last one also scores the deal).
func (m *Match) Advance() ([]Event, error) {
	if m.Awaiting() != AwaitNone {
		return nil, errWrongPhase
	}
	var events []Event
	var err error
	switch {
	case m.waitingForCards():
		events = m.dealCards()
	case m.dogPending:
		m.dogPending = false
		events = []Event{seatEvent(evDogTaken, m.deal.Taker())}
	case m.deal.Phase() == tarot.TrickDone:
		events, err = m.collect()
	case m.deal.Turn() >= 0:
		events, err = m.computerStep()
	default:
		err = errors.New("game: nothing to advance")
	}
	if err != nil {
		return nil, err
	}
	m.version++
	return events, nil
}

// NextDeal deals again after a scored deal.
func (m *Match) NextDeal() ([]Event, error) {
	if m.Awaiting() != AwaitNextDeal {
		return nil, errWrongPhase
	}
	events := m.dealCards()
	m.version++
	return events, nil
}

// dealCards shuffles and deals the next deal; the dealer moves on every time.
func (m *Match) dealCards() []Event {
	dealer := m.firstDeal
	if m.deal != nil {
		dealer = (m.deal.Dealer() + 1) % m.cfg.Players
	}
	m.deal = tarot.NewDeal(m.cfg.Players, dealer, m.rng(streamDeal, m.dealt))
	m.dealt++
	m.dogPending = false
	events := []Event{{Type: evDeal, Dealer: ptr(dealer)}}
	if m.deal.Cancelled() {
		events = append(events, seatEvent(evPetitSec, m.deal.PetitSecSeat()))
	}
	return events
}

// collect gives the trick to its winner and scores the deal after the last one.
func (m *Match) collect() ([]Event, error) {
	res, err := m.deal.CollectTrick()
	if err != nil {
		return nil, err
	}
	cards := make([]tarot.Card, len(res.Plays))
	for i, p := range res.Plays {
		cards[i] = p.Card
	}
	events := []Event{{Type: evTrickWon, Seat: ptr(res.Winner), Cards: cards, Points: ptr(res.Points)}}
	if res.ExcuseKeptBy >= 0 {
		events = append(events, seatEvent(evExcuseKept, res.ExcuseKeptBy))
	}
	if res.PetitLostBy >= 0 {
		events = append(events, Event{Type: evPetitCaptured, Seat: ptr(res.Winner), From: ptr(res.PetitLostBy)})
	}
	if res.PetitAuBout >= 0 {
		events = append(events, seatEvent(evPetitAuBout, res.PetitAuBout))
	}
	if res.Last {
		events = append(events, m.scoreDeal()...)
	}
	return events, nil
}

// scoreDeal adds the result to the match, and ends it after the last deal.
func (m *Match) scoreDeal() []Event {
	r := m.deal.Result()
	for seat, s := range r.Scores {
		m.scores[seat] += s
	}
	m.history = append(m.history, HistoryEntry{
		Deal: len(m.history) + 1, Contract: r.Bid.String(), Taker: r.Taker, Made: r.Made,
		Scores: r.Scores,
	})
	m.record = dealRecord(r, m.deal.ShownPoignees())
	events := []Event{{Type: evDealScored}}
	if m.cfg.Deals > 0 && len(m.history) >= m.cfg.Deals {
		m.over = true
		events = append(events, Event{Type: evMatchOver, Ranking: m.ranking()})
	}
	return events
}

// dealRecord sums up a result from the human's point of view, for the statistics.
func dealRecord(r *tarot.Result, shown []tarot.ShownPoignee) *store.DealRecord {
	rec := &store.DealRecord{
		Role: store.RoleDefence, Bid: r.Bid.String(), Made: r.Made, Score: r.Scores[Human],
	}
	switch Human {
	case r.Taker:
		rec.Role = store.RoleTaker
		rec.SlamAnnounced, rec.SlamMade = r.Chelem.Announced, r.Chelem.Made
	case r.Partner:
		rec.Role = store.RolePartner
	}
	side := 1
	if rec.Role == store.RoleDefence {
		side = -1
	}
	rec.PetitAuBout = r.PetitAuBout == side
	for _, p := range shown {
		if p.Seat == Human {
			rec.Poignee = string(p.Level)
		}
	}
	return rec
}
