package game

import (
	"fmt"

	"tarot/internal/tarot"
)

// saveVersion is to be increased if the format of save.json changes.
const saveVersion = 1

// savedMatch is the JSON form of a Match. It holds hidden cards and the seed:
// it goes to the save file only, never to the interface.
type savedMatch struct {
	Version    int            `json:"version"`
	ID         string         `json:"id"`
	Config     Config         `json:"config"`
	Seed       uint64         `json:"seed"`
	Characters []string       `json:"characters"`
	Scores     []int          `json:"scores"`
	FirstDeal  int            `json:"firstDeal"`
	Dealt      int            `json:"dealt"`
	Changes    int            `json:"changes"`
	Deal       *tarot.Deal    `json:"deal"`
	DogPending bool           `json:"dogPending"`
	History    []HistoryEntry `json:"history"`
}

// saved returns the form of the match that goes into the save file.
func (m *Match) saved() savedMatch {
	return savedMatch{
		Version: saveVersion, ID: m.id, Config: m.cfg, Seed: m.seed, Characters: m.characters,
		Scores: m.scores, FirstDeal: m.firstDeal, Dealt: m.dealt, Changes: m.version,
		Deal: m.deal, DogPending: m.dogPending, History: m.history,
	}
}

// restore rebuilds a match from a save, refusing anything inconsistent.
func restore(s savedMatch) (*Match, error) {
	n := s.Config.Players
	switch {
	case s.Version != saveVersion:
		return nil, fmt.Errorf("game: save version %d, want %d", s.Version, saveVersion)
	case s.Config != s.Config.Sanitise() || s.Seed == 0:
		return nil, fmt.Errorf("game: invalid configuration in save")
	case len(s.Characters) != n || len(s.Scores) != n || s.FirstDeal < 0 || s.FirstDeal >= n:
		return nil, fmt.Errorf("game: save does not fit %d players", n)
	case s.Deal != nil && s.Deal.Players() != n:
		return nil, fmt.Errorf("game: saved deal is not for %d players", n)
	case s.DogPending && (s.Deal == nil || s.Deal.Phase() != tarot.Discarding):
		return nil, fmt.Errorf("game: saved dog is not where it should be")
	}
	for _, h := range s.History {
		if len(h.Scores) != n {
			return nil, fmt.Errorf("game: saved history does not fit %d players", n)
		}
	}
	m := &Match{
		id: s.ID, cfg: s.Config, seed: s.Seed, characters: s.Characters, scores: s.Scores,
		firstDeal: s.FirstDeal, dealt: s.Dealt, version: s.Changes, deal: s.Deal,
		dogPending: s.DogPending, history: s.History,
	}
	if m.history == nil {
		m.history = []HistoryEntry{}
	}
	m.defaultPlayers()
	return m, nil
}
