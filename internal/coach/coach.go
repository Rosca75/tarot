// Package coach advises the human player in the learning mode.
package coach

import (
	"math/rand/v2"

	"tarot/internal/tarot"
)

// Reason is one explanation, translated in the frontend under coach.reason.<code>.
type Reason struct {
	Code   string         `json:"code"`
	Params map[string]any `json:"params"`
}

// Hint is the action the coach would choose, and why.
type Hint struct {
	Kind    string       `json:"kind"` // bid, call, discard, announce, play
	Bid     *tarot.Bid   `json:"bid"`
	Card    *tarot.Card  `json:"card"`
	Cards   []tarot.Card `json:"cards"`
	Chelem  bool         `json:"chelem"`
	Reasons []Reason     `json:"reasons"`
}

// Action is what the human just did.
type Action struct {
	Kind   string
	Bid    tarot.Bid
	Card   tarot.Card
	Cards  []tarot.Card
	Chelem bool
}

// Feedback judges an action after the fact.
type Feedback struct {
	Verdict string   `json:"verdict"` // great, ok, mistake
	Kind    string   `json:"kind"`
	Best    Hint     `json:"best"`
	Reasons []Reason `json:"reasons"`
}

// Coach gives hints and feedback.
type Coach struct{ rng *rand.Rand }

// New creates a coach.
func New(rng *rand.Rand) *Coach { return &Coach{rng} }

// Suggest proposes an action for the player whose turn it is. Placeholder.
func (c *Coach) Suggest(o tarot.Observation) Hint { return Hint{Kind: "none"} }

// Review judges the action a the player took in the situation before. Placeholder.
func (c *Coach) Review(before tarot.Observation, a Action) Feedback {
	return Feedback{Verdict: "ok", Kind: a.Kind}
}
