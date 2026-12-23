package ai

import (
	"math"
	"math/rand/v2"
	"testing"

	"tarot/internal/tarot"
)

// sample is one observation of the regression.
type sample struct {
	f [3]handWeights // before the dog, after the discard, without the dog
	y [3]float64
}

// fitHands plays many deals with the current policy and finds by least squares
// the weights that predict the margin best.
func fitHands(t *testing.T, n int) {
	samples := make([]sample, *fitDeals)
	inParallel(func(i int, rng *rand.Rand) {
		for ; i < len(samples); i += *fitWorkers {
			samples[i] = takeSample(n, rng)
		}
	})
	for i, w := range []*handWeights{&learnt.Hand[n-3], &learnt.Keep[n-3], &learnt.Sans[n-3]} {
		*w = regress(samples, i)
		errors, sum := 0.0, 0.0
		for j := range samples {
			e := samples[j].y[i] - w.value(&samples[j].f[i])
			errors += e * e
			sum += samples[j].y[i]
		}
		size := float64(len(samples))
		t.Logf("%d players, table %d: mean margin %.1f, spread %.1f", n, i, sum/size, math.Sqrt(errors/size))
		t.Logf("  %.1f", *w)
	}
}

// takeSample plays one deal twice, with and without the dog.
func takeSample(n int, rng *rand.Rand) (s sample) {
	for {
		d := tarot.NewDeal(n, rng.IntN(n), rng)
		taker, value := bestHand(d, 12, rng)
		if value < -40 {
			continue
		}
		setup, dog := practiceSetup(d, taker, tarot.Garde, rng)
		describeHand(d.Hand(taker), n, &s.f[0])
		describeHand(setup.Hands[taker], n, &s.f[1])
		s.y[0] = margin(setup, dog)
		s.y[1] = s.y[0] - float64(setup.Pile.Points()) // counted apart by planSuit
		sans, _ := practiceSetup(d, taker, tarot.GardeSans, rng)
		s.f[2], s.y[2] = s.f[0], margin(sans, dog)
		return s
	}
}

// margin plays a deal and returns the distance to the target, in half-points.
func margin(s tarot.SimSetup, dog tarot.CardSet) float64 {
	g := start(s, dog)
	g.finish()
	points, oudlers := g.sim.AttackPoints()
	return float64(points - tarot.Target(oudlers.Len()))
}

// regress finds the weights that predict y best (least squares).
func regress(samples []sample, which int) (w handWeights) {
	a := make([][]float64, handFeatures)
	for r := range a {
		a[r] = make([]float64, handFeatures+1)
	}
	for i := range samples {
		addEquation(a, samples[i].f[which][:], samples[i].y[which])
	}
	copy(w[:], solve(a))
	return w
}

// addEquation adds one observation, y ≈ Σ f·x, to the system to solve.
func addEquation(a [][]float64, f []float64, y float64) {
	for r := range f {
		if f[r] == 0 {
			continue
		}
		for c := range f {
			a[r][c] += f[r] * f[c]
		}
		a[r][len(f)] += f[r] * y
	}
}

// solve finds x in the linear system whose rows are given with the right-hand
// side at the end (Gaussian elimination, with a small penalty on large values).
func solve(a [][]float64) []float64 {
	for r := range a {
		a[r][r] += 30
	}
	for r := range a {
		for q := range a {
			if q == r {
				continue
			}
			k := a[q][r] / a[r][r]
			for c := r; c < len(a[q]); c++ {
				a[q][c] -= k * a[r][c]
			}
		}
	}
	x := make([]float64, len(a))
	for r := range a {
		x[r] = a[r][len(a)] / a[r][r]
	}
	return x
}
