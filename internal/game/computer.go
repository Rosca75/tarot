package game

import (
	"fmt"
	"log"

	"tarot/internal/ai"
	"tarot/internal/tarot"
)

// protect runs code of a computer player or of the coach, and turns a panic
// into an error: a bug there must not take the game down.
func protect(f func()) (err error) {
	defer func() {
		if p := recover(); p != nil {
			err = fmt.Errorf("panic: %v", p)
		}
	}()
	f()
	return nil
}

// computerStep makes the computer player whose turn it is act once. If it
// panics or answers something illegal, the first legal action is used.
func (m *Match) computerStep() ([]Event, error) {
	seat := m.deal.Turn()
	var events []Event
	var err error
	panicked := protect(func() {
		player := m.newAI(ai.Level(m.cfg.Level), m.rng(streamAI, m.version))
		events, err = m.ask(player, seat, m.deal.Observe(seat))
	})
	if panicked != nil {
		err = panicked
	}
	if err == nil {
		return events, nil
	}
	log.Printf("[game] computer player at seat %d, phase %s: %v; playing the first legal action",
		seat, m.deal.Phase(), err)
	return m.firstLegal(seat)
}

// ask puts the question of the current phase to a computer player and applies
// the answer.
func (m *Match) ask(p ai.Player, seat int, o tarot.Observation) ([]Event, error) {
	switch m.deal.Phase() {
	case tarot.Bidding:
		return m.applyBid(seat, p.Bid(o))
	case tarot.Calling:
		return m.applyCall(seat, p.Call(o))
	case tarot.Discarding:
		cards, chelem := p.Discard(o)
		return m.applyDiscard(seat, cards, chelem)
	case tarot.Announcing:
		return m.applyAnnounce(seat, p.Announce(o))
	case tarot.Playing:
		card, poignee := p.Play(o)
		return m.applyPlay(seat, card, poignee)
	}
	return nil, errWrongPhase
}

// firstLegal is the fallback action: pass, no slam, or the first legal choice.
func (m *Match) firstLegal(seat int) ([]Event, error) {
	switch m.deal.Phase() {
	case tarot.Bidding:
		return m.applyBid(seat, tarot.Pass)
	case tarot.Calling:
		return m.applyCall(seat, m.deal.CallableCards()[0])
	case tarot.Discarding:
		return m.applyDiscard(seat, firstDiscard(m.deal), false)
	case tarot.Announcing:
		return m.applyAnnounce(seat, false)
	case tarot.Playing:
		return m.applyPlay(seat, m.deal.LegalCards()[0], tarot.NoPoignee)
	}
	return nil, errWrongPhase
}

// firstDiscard builds a legal discard: ordinary cards first, then as many of
// the lowest trumps as it takes.
func firstDiscard(d *tarot.Deal) []tarot.Card {
	choices := tarot.SetOf(d.DiscardChoices()...)
	trumps := choices.OfSuit(tarot.Trumps)
	cards := choices.Minus(trumps).Cards()
	cards = append(cards, trumps.Cards()...)
	return cards[:d.Rules().DogSize()]
}
