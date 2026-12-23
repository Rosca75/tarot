// Package coach advises the human player in the learning mode: what to do
// (Suggest), and what to think of what they did (Review).
//
// It only receives a tarot.Observation, so it knows nothing that the player could
// not know. It works in two halves:
//
//	think.go            what each action is worth, asked to the level 4 player
//	facts.go, *_pros.go what is certain about the situation, and which principles
//	                    speak for or against each action
//
// The advice is an action that is as good as the best one, or very nearly, and
// that can be explained. reasons.go lists all the explanations.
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

// Kinds of actions.
const (
	kindNone     = "none"
	kindBid      = "bid"
	kindCall     = "call"
	kindDiscard  = "discard"
	kindAnnounce = "announce"
	kindPlay     = "play"
)

// Verdicts.
const (
	verdictGreat   = "great"
	verdictOK      = "ok"
	verdictMistake = "mistake"
)

// Coach gives hints and feedback. All its random draws come from one seed, so
// that it always says the same thing about the same situation.
type Coach struct{ seed uint64 }

// New creates a coach.
func New(rng *rand.Rand) *Coach { return &Coach{seed: rng.Uint64()} }

// kindOf tells which decision the player has to make.
func kindOf(o *tarot.Observation) string {
	if o.Turn != o.Seat {
		return kindNone
	}
	switch o.Phase {
	case tarot.Bidding:
		return kindBid
	case tarot.Calling:
		return kindCall
	case tarot.Discarding:
		return kindDiscard
	case tarot.Announcing:
		return kindAnnounce
	case tarot.Playing:
		return kindPlay
	}
	return kindNone
}

// Suggest proposes an action for the player whose turn it is, with one to three
// reasons. The kind is "none" if the player has nothing to decide.
func (c *Coach) Suggest(o tarot.Observation) Hint {
	return c.study(&o).hint()
}

// Review judges the action a that the player took in the situation before.
func (c *Coach) Review(before tarot.Observation, a Action) Feedback {
	s := c.study(&before)
	if s == nil || s.kind != a.Kind {
		return Feedback{Verdict: verdictOK, Kind: a.Kind, Best: Hint{Kind: kindNone}}
	}
	return s.review(a)
}
