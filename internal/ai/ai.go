// Package ai contains the computer players. They only ever receive a
// tarot.Observation, which holds no hidden card: they cannot cheat.
package ai

import (
	"math/rand/v2"

	"tarot/internal/tarot"
)

// Level is the strength of a computer player, 1 (beginner) to 4 (master).
type Level int

// Player is what the game asks of a computer player.
type Player interface {
	Bid(o tarot.Observation) tarot.Bid
	Call(o tarot.Observation) tarot.Card
	Discard(o tarot.Observation) (cards []tarot.Card, chelem bool)
	Announce(o tarot.Observation) bool
	Play(o tarot.Observation) (tarot.Card, tarot.Poignee)
}

// New creates a computer player of the given level.
func New(level Level, rng *rand.Rand) Player { return &random{rng} }
