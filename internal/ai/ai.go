// Package ai contains the computer players. They only ever receive a
// tarot.Observation, which holds no hidden card: they cannot cheat.
//
// How it is organised, from the simplest to the strongest:
//
//	beginner.go           level 1, a few rules of thumb and some whims
//	player.go, policy.go  levels 2 and 3, which weigh arguments for each card
//	master.go, search.go  level 4, which also imagines the hidden cards and plays
//	                      hundreds of possible deals to the end before choosing
//
// docs/04-AI-LEVELS.md explains the method and gives the measured results.
package ai

import (
	"math/rand/v2"

	"tarot/internal/tarot"
)

// Level is the strength of a computer player, 1 (beginner) to 4 (master).
type Level int

// The four levels, named after the strength of the coffee.
const (
	Noisette  Level = 1 + iota // beginner
	CafeCreme                  // amateur
	Espresso                   // experienced
	Ristretto                  // master
)

// Player is what the game asks of a computer player.
type Player interface {
	Bid(o tarot.Observation) tarot.Bid
	Call(o tarot.Observation) tarot.Card
	Discard(o tarot.Observation) (cards []tarot.Card, chelem bool)
	Announce(o tarot.Observation) bool
	Play(o tarot.Observation) (tarot.Card, tarot.Poignee)
}

// New creates a computer player of the given level. All its hesitations come
// from rng: with the same seed and the same cards, it plays the same way.
func New(level Level, rng *rand.Rand) Player {
	return NewWithBudget(level, rng, NormalBudget())
}

// NewWithBudget is New with a limit on the thinking of level 4 (ignored by the
// other levels). A level out of range gives the nearest one.
func NewWithBudget(level Level, rng *rand.Rand, budget Budget) Player {
	switch {
	case level <= Noisette:
		return &beginner{rng: rng}
	case level == CafeCreme:
		return &player{rng: rng, skill: amateur}
	case level == Espresso:
		return &player{rng: rng, skill: experienced}
	}
	return &master{player: player{rng: rng, skill: experienced}, budget: budget}
}
