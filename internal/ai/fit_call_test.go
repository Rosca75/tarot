package ai

import (
	"math/rand/v2"
	"sync"
	"testing"

	"tarot/internal/tarot"
)

// fitCall tries the four calls of many takers with five players, and learns by
// least squares what makes a call better than the average one of the same hand.
func fitCall(t *testing.T) {
	var mu sync.Mutex
	a := make([][]float64, callFeatures)
	for r := range a {
		a[r] = make([]float64, callFeatures+1)
	}
	inParallel(func(_ int, rng *rand.Rand) {
		for range *fitDeals / *fitWorkers {
			d := tarot.NewDeal(5, rng.IntN(5), rng)
			taker, value := bestHand(d, 0, rng)
			if value < -15 {
				continue
			}
			f, y := tryCalls(d, taker)
			mu.Lock()
			for k := range f {
				addEquation(a, f[k][:], y[k])
			}
			mu.Unlock()
		}
	})
	copy(learnt.Call[:], solve(a))
	t.Logf("call: %.1f", learnt.Call)
}

// tryCalls plays the deal once per callable card. Features and results are given
// as differences from their average over the four calls.
func tryCalls(d *tarot.Deal, taker int) (f [4]callWeights, y [4]float64) {
	w := wholeWorld(d)
	var meanF callWeights
	meanY := 0.0
	for k, c := range callable(d.Hand(taker)).Cards() {
		g := start(open(5, d.Dealer(), &w, taker, tarot.Garde, c, &learnt.Keep[2]), d.Dog())
		g.finish()
		f[k], y[k] = describeCall(d.Hand(taker), c), float64(g.sim.Score(taker))/4
		meanY += y[k] / 4
		for r := range meanF {
			meanF[r] += f[k][r] / 4
		}
	}
	for k := range f {
		y[k] -= meanY
		for r := range meanF {
			f[k][r] -= meanF[r]
		}
	}
	return f, y
}
