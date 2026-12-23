package game

import (
	"log"
	"slices"

	"tarot/internal/coach"
	"tarot/internal/tarot"
)

// errorCode gives the code sent to the interface for an error.
func errorCode(err error) string {
	if rule, ok := err.(*tarot.RuleError); ok {
		return rule.Code
	}
	log.Printf("[game] %v", err)
	return "unknown"
}

// refusal explains why the human cannot act now.
func (m *Match) refusal() error {
	if !m.waitingForCards() && !m.dogPending && m.deal.Turn() > Human {
		return &tarot.RuleError{Code: tarot.ErrNotYourTurn}
	}
	return errWrongPhase
}

// act performs an action of the human and, in the learning mode, asks the coach
// what it thinks of it. kind is the value Awaiting must have.
func (m *Match) act(kind string, a coach.Action,
	apply func() ([]Event, error)) ([]Event, *coach.Feedback, error) {
	if m.Awaiting() != kind {
		return nil, nil, m.refusal()
	}
	var before tarot.Observation
	if m.cfg.Coach {
		before = m.deal.Observe(Human)
	}
	events, err := apply()
	if err != nil {
		return nil, nil, err
	}
	var feedback *coach.Feedback
	if m.cfg.Coach {
		a.Kind = kind
		feedback = m.review(before, a)
	}
	m.version++
	return events, feedback, nil
}

// review asks the coach to judge an action; nil if it fails.
func (m *Match) review(before tarot.Observation, a coach.Action) *coach.Feedback {
	var f coach.Feedback
	a.Cards = slices.Clone(a.Cards)
	err := protect(func() {
		f = m.newCoach(m.rng(streamCoach, m.version)).Review(before, a)
	})
	if err != nil {
		log.Printf("[game] coach review: %v", err)
		return nil
	}
	f.Best = tidyHint(f.Best)
	if f.Reasons == nil {
		f.Reasons = []coach.Reason{}
	}
	return &f
}

// Bid is the human's bid.
func (m *Match) Bid(b tarot.Bid) ([]Event, *coach.Feedback, error) {
	return m.act(AwaitBid, coach.Action{Bid: b}, func() ([]Event, error) {
		return m.applyBid(Human, b)
	})
}

// Call is the human's called card.
func (m *Match) Call(c tarot.Card) ([]Event, *coach.Feedback, error) {
	return m.act(AwaitCall, coach.Action{Card: c}, func() ([]Event, error) {
		return m.applyCall(Human, c)
	})
}

// Discard is the human's discard.
func (m *Match) Discard(cards []tarot.Card, chelem bool) ([]Event, *coach.Feedback, error) {
	return m.act(AwaitDiscard, coach.Action{Cards: cards, Chelem: chelem}, func() ([]Event, error) {
		return m.applyDiscard(Human, cards, chelem)
	})
}

// Announce is the human's answer about a slam (Garde sans or contre).
func (m *Match) Announce(chelem bool) ([]Event, *coach.Feedback, error) {
	return m.act(AwaitAnnounce, coach.Action{Chelem: chelem}, func() ([]Event, error) {
		return m.applyAnnounce(Human, chelem)
	})
}

// Play is the human's card.
func (m *Match) Play(c tarot.Card, p tarot.Poignee) ([]Event, *coach.Feedback, error) {
	return m.act(AwaitPlay, coach.Action{Card: c}, func() ([]Event, error) {
		return m.applyPlay(Human, c, p)
	})
}
