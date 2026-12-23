package ai

import (
	"testing"

	"tarot/internal/tarot"
)

// BenchmarkRollout plays a whole simulated deal: the unit of cost of level 4.
func BenchmarkRollout(b *testing.B) {
	rng := tarot.NewRand(4)
	s, dog := practiceDeal(4, rng)
	for b.Loop() {
		g := start(s, dog)
		g.finish()
	}
}
