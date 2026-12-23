package ai

import (
	"math"
	"math/rand/v2"
	"testing"
	"time"

	"tarot/internal/tarot"
)

// batch is the number of decisions studied between two changes of the weights.
const batch = 6000

// fitPlay improves the weights of the card play for n players.
//
// It is a policy gradient, in the simplest form there is: at a decision, all the
// cards are tried and each version of the deal is played to its end; then the
// weights move towards the cards that did better than the average choice.
func fitPlay(t *testing.T, n int) {
	w, pool := &learnt.Play[n-3], readPool(t)
	var speed, size, average playWeights // of the Adam method; average of the second half
	averaged := float32(0)
	begin, limit := time.Now(), time.Duration(*fitMinutes*float64(time.Minute))
	for step := 1; time.Since(begin) < limit; step++ {
		sum := studyBatch(n, step, w, pool)
		progress := float64(time.Since(begin)) / float64(limit)
		rate := *fitRate * (1 - 0.9*progress)
		if progress > 0.5 {
			averaged++
		}
		each(func(r, s, k, f int) {
			x, a, b := &w[r][s][k][f], &speed[r][s][k][f], &size[r][s][k][f]
			g := sum.grad[r][s][k][f]/batch - 0.0001**x
			*a = 0.9**a + 0.1*g
			*b = 0.995**b + 0.005*g*g
			*x += float32(rate * float64(*a) / (math.Sqrt(float64(*b)) + 1e-6))
			if averaged > 0 {
				average[r][s][k][f] += *x
			}
		})
		if step%40 == 0 {
			t.Logf("%d players, step %d, regret %.3f, %.0fs", n, step, sum.regret/float64(sum.count), time.Since(begin).Seconds())
		}
	}
	each(func(r, s, k, f int) { w[r][s][k][f] = average[r][s][k][f] / averaged })
}

// each visits all the weights.
func each(visit func(role, stage, move, feature int)) {
	for r := range roleCount {
		for s := range stageCount {
			for k := range moveCount {
				for f := range featureCount {
					visit(r, s, k, f)
				}
			}
		}
	}
}

// lesson gathers what a batch of decisions teaches.
type lesson struct {
	grad   playWeights
	regret float64 // points lost compared with the card that was best in the end
	count  int
}

// studyBatch plays deals until enough decisions have been studied. Half of the
// time, one of the sides is an old opponent.
func studyBatch(n, step int, w *playWeights, pool []tables) *lesson {
	lessons := make([]lesson, *fitWorkers)
	inParallel(func(i int, _ *rand.Rand) {
		rng := tarot.NewRand(*fitSeed<<32 + uint64(step*100+i))
		for lessons[i].count < batch / *fitWorkers {
			s, dog := practiceDeal(n, rng)
			g := start(s, dog)
			if len(pool) > 0 && rng.IntN(2) == 0 {
				g.books[rng.IntN(2)] = &pool[rng.IntN(len(pool))].Play[n-3]
			}
			lessons[i].study(g, w, s.Bid.Multiplier(), rng)
		}
	})
	sum := &lessons[0]
	for i := range lessons[1:] {
		o := &lessons[i+1]
		each(func(r, s, k, f int) { sum.grad[r][s][k][f] += o.grad[r][s][k][f] })
		sum.regret += o.regret
		sum.count += o.count
	}
	return sum
}

// study plays one deal and stops at one decision out of four to try every card.
func (l *lesson) study(g game, student *playWeights, multiplier int, rng *rand.Rand) {
	var v view
	for !g.sim.Done() {
		legal := g.sim.Legal()
		if legal.Len() == 1 {
			g.play(legal.Lowest())
			continue
		}
		g.view(&v)
		v.prepare()
		v.setPartner(g.partner)
		if choices := v.distinct().Cards(); v.book == student && len(choices) > 1 && rng.IntN(4) == 0 {
			l.learn(&g, &v, choices, multiplier)
		}
		if rng.IntN(12) == 0 {
			g.play(legal.Nth(rng.IntN(legal.Len()))) // sees unusual situations too
		} else {
			g.play(v.pick())
		}
	}
}

// learn tries every card at one decision and notes in which direction the
// weights should go.
func (l *lesson) learn(g *game, v *view, choices []tarot.Card, multiplier int) {
	var about [24]features
	var chance, result [24]float64
	w := v.weights()
	high, best := math.Inf(-1), math.Inf(-1)
	for i, c := range choices {
		v.describe(c, &about[i])
		chance[i] = float64(dot(&about[i], w)+v.principle(c, &about[i])) * *fitSharp
		high = max(high, chance[i])
		fork := *g
		fork.play(c)
		fork.finish()
		result[i] = float64(max(-150, min(150, fork.sim.PerDefender()/multiplier)))
		if v.role == roleDefender {
			result[i] = -result[i]
		}
		best = max(best, result[i])
	}
	sum, mean := 0.0, 0.0
	for i := range choices {
		chance[i] = math.Exp(chance[i] - high)
		sum += chance[i]
	}
	for i := range choices {
		chance[i] /= sum
		mean += chance[i] * result[i]
	}
	grad := &l.grad[v.role][v.stage()][v.kind()]
	for i := range choices {
		push := float32(chance[i] * (result[i] - mean) / 25)
		for f := range about[i] {
			grad[f] += push * about[i][f]
		}
	}
	l.regret += best - mean
	l.count++
}
