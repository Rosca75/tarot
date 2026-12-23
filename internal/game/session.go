package game

import (
	"log"

	"tarot/internal/coach"
	"tarot/internal/store"
	"tarot/internal/tarot"
)

// Session is what the application talks to: the current match, saved after
// every step, and the statistics. It is not safe for concurrent use: App holds
// a lock around every call.
type Session struct {
	store *store.Store
	match *Match // nil when no match is loaded

	// prepare, if set, adjusts a match that has just been created or loaded
	// (tests use it to plug in their own computer players).
	prepare func(*Match)
}

// NewSession opens a session on a store.
func NewSession(st *store.Store) *Session { return &Session{store: st} }

// Settings returns the stored settings.
func (s *Session) Settings() store.Settings { return s.store.Settings() }

// SaveSettings stores the settings and returns them as kept.
func (s *Session) SaveSettings(v store.Settings) store.Settings {
	kept, err := s.store.SaveSettings(v)
	if err != nil {
		log.Printf("[game] cannot save the settings: %v", err)
	}
	return kept
}

// Stats returns the statistics.
func (s *Session) Stats() store.Stats { return s.store.Stats() }

// ResetStats empties the statistics.
func (s *Session) ResetStats() store.Stats {
	empty := store.NewStats()
	if err := s.store.SaveStats(empty); err != nil {
		log.Printf("[game] cannot reset the statistics: %v", err)
		return s.store.Stats()
	}
	return empty
}

// load returns the match in memory, else the saved one, else nil.
func (s *Session) load() *Match {
	if s.match != nil {
		return s.match
	}
	var saved savedMatch
	var m *Match
	var err error
	found := false
	if p := protect(func() { found = s.store.LoadGame(&saved) }); p != nil {
		found, err = true, p
	} else if found {
		m, err = restore(saved)
	}
	if err != nil {
		log.Printf("[game] unusable saved game: %v", err)
		s.store.DiscardGame()
		return nil
	}
	if !found {
		return nil
	}
	s.adopt(m)
	return m
}

// adopt makes m the current match.
func (s *Session) adopt(m *Match) {
	if s.prepare != nil {
		s.prepare(m)
	}
	s.match = m
}

// HasSave tells whether there is a match to resume.
func (s *Session) HasSave() bool {
	m := s.load()
	return m != nil && !m.Over()
}

// update builds the answer to a request.
func (s *Session) update(events []Event, f *coach.Feedback, err error) Update {
	u := Update{Events: events, View: emptyView(), Feedback: f}
	if u.Events == nil {
		u.Events = []Event{}
	}
	if err != nil {
		u.Error = errorCode(err)
	}
	if s.match != nil {
		u.View = s.match.View()
	}
	return u
}

// persist saves the match after a step, or deletes the save once it is over,
// and adds what the step produced to the statistics.
func (s *Session) persist() {
	m := s.match
	var err error
	if m.Over() {
		err = s.store.DeleteGame()
	} else {
		err = s.store.SaveGame(m.saved())
	}
	if err != nil {
		log.Printf("[game] cannot save the game: %v", err)
	}
	record := m.record
	m.record = nil
	if record == nil || m.cfg.Coach {
		return // games with the coach do not count
	}
	stats := s.store.Stats()
	stats.AddDeal(m.cfg.Players, m.cfg.Level, *record)
	if m.Over() {
		stats.AddMatch(m.cfg.Players, m.cfg.Level, m.humanWon())
	}
	if err := s.store.SaveStats(stats); err != nil {
		log.Printf("[game] cannot save the statistics: %v", err)
	}
}

// NewGame starts a match, replacing any other, and remembers its setup.
func (s *Session) NewGame(cfg Config) Update {
	m, events := NewMatch(cfg)
	s.adopt(m)
	settings := s.store.Settings()
	last := m.cfg // without the seed
	settings.LastConfig = &last
	s.SaveSettings(settings)
	s.persist()
	return s.update(events, nil, nil)
}

// Resume returns the match in progress.
func (s *Session) Resume() Update {
	if !s.HasSave() {
		return s.update(nil, nil, errWrongPhase)
	}
	return s.update(nil, nil, nil)
}

// View returns the current view, or an empty one (gameId "") without a match.
func (s *Session) View() View {
	if m := s.load(); m != nil {
		return m.View()
	}
	return emptyView()
}

// step runs one change on the current match, then saves it.
func (s *Session) step(f func(*Match) ([]Event, *coach.Feedback, error)) Update {
	m := s.load()
	if m == nil {
		return s.update(nil, nil, errWrongPhase)
	}
	events, feedback, err := f(m)
	if err == nil {
		s.persist()
	}
	return s.update(events, feedback, err)
}

// Advance performs one step that needs no decision from the human.
func (s *Session) Advance() Update {
	return s.step(func(m *Match) ([]Event, *coach.Feedback, error) {
		events, err := m.Advance()
		return events, nil, err
	})
}

// NextDeal deals again after a scored deal.
func (s *Session) NextDeal() Update {
	return s.step(func(m *Match) ([]Event, *coach.Feedback, error) {
		events, err := m.NextDeal()
		return events, nil, err
	})
}

// Bid is the human's bid, by name.
func (s *Session) Bid(name string) Update {
	return s.step(func(m *Match) ([]Event, *coach.Feedback, error) {
		var b tarot.Bid
		if err := b.UnmarshalText([]byte(name)); err != nil {
			return nil, nil, errWrongPhase
		}
		return m.Bid(b)
	})
}

// Call is the human's called card.
func (s *Session) Call(c tarot.Card) Update {
	return s.step(func(m *Match) ([]Event, *coach.Feedback, error) { return m.Call(c) })
}

// Discard is the human's discard.
func (s *Session) Discard(cards []tarot.Card, chelem bool) Update {
	return s.step(func(m *Match) ([]Event, *coach.Feedback, error) { return m.Discard(cards, chelem) })
}

// Announce is the human's answer about a slam.
func (s *Session) Announce(chelem bool) Update {
	return s.step(func(m *Match) ([]Event, *coach.Feedback, error) { return m.Announce(chelem) })
}

// Play is the human's card, with a handful or "".
func (s *Session) Play(c tarot.Card, poignee string) Update {
	return s.step(func(m *Match) ([]Event, *coach.Feedback, error) {
		return m.Play(c, tarot.Poignee(poignee))
	})
}

// Hint asks the coach for advice.
func (s *Session) Hint() coach.Hint {
	if m := s.load(); m != nil {
		return m.Hint()
	}
	return noHint()
}

// Abandon drops the match and its save. An endless match can only end this
// way, so it is counted in the statistics then.
func (s *Session) Abandon() bool {
	m := s.load()
	if m != nil && !m.over && !m.cfg.Coach && m.cfg.Deals == 0 && len(m.history) > 0 {
		stats := s.store.Stats()
		stats.AddMatch(m.cfg.Players, m.cfg.Level, m.humanWon())
		if err := s.store.SaveStats(stats); err != nil {
			log.Printf("[game] cannot save the statistics: %v", err)
		}
	}
	s.match = nil
	if err := s.store.DeleteGame(); err != nil {
		log.Printf("[game] cannot delete the saved game: %v", err)
		return false
	}
	return true
}
