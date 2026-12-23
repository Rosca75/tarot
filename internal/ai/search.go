package ai

import (
	"math"
	"math/rand/v2"
	"runtime"
	"sync"
	"sync/atomic"
	"time"

	"tarot/internal/tarot"
)

// Budget limits the thinking of level 4.
type Budget struct {
	Worlds int // imagined deals per card
	Setup  int // imagined deals per bid, call or discard
	// Time stops the search early on a slow computer; 0 means no limit. The same
	// seed gives the same move only if this limit is not reached.
	Time    time.Duration
	Workers int // goroutines (threads); 0 means one per processor. No effect on the choice
	// hurry gives up early the options that are clearly worse than the natural one.
	// Their Value is then less precise.
	hurry bool
}

// NormalBudget is what the game uses. The players of level 4 use less of it (see
// enough); the coach uses all of it.
func NormalBudget() Budget {
	return Budget{Worlds: 400, Setup: 800, Time: 600 * time.Millisecond}
}

// Option is one possible action and what level 4 thinks of it.
type Option struct {
	Card   tarot.Card   // to play or to call; NoCard otherwise
	Bid    tarot.Bid    // during the bidding
	Cards  []tarot.Card // discard
	Chelem bool         // slam announced with the discard, or before the first trick
	Value  float64      // average score of the player at the end of the deal
	Win    float64      // chance that the player's side wins the deal
	Slam   float64      // chance that the player's side makes every trick

	// Gain over the natural option (the choice of level 3) in the same worlds, and
	// the standard error of that gain. Both are 0 for the natural option itself.
	gain, doubt float64
}

// tryOut plays option i to the end in an imagined world, with players in these
// moods, and returns the finished game. ok is false when nothing is played
// (everybody passes).
type tryOut func(w *world, m *moods, i int) (sim tarot.Sim, ok bool)

// Number of exchanges made to turn a random world into a believable one, and
// then to get a different one.
const (
	warmUp  = 30
	between = 8
)

// temper is the size of the moods. The gap between two reasonable cards is often
// smaller than that in the eyes of the policy.
const temper = 0.25

// block is how many worlds a goroutine takes at a time.
const block = 8

// tallyOf adds up the results of one option. Whole numbers only: the total does
// not depend on the order in which the goroutines finish.
type tallyOf struct {
	score, won, slam atomic.Int64
	gain, squares    atomic.Int64 // sums of the gains over the natural option, and of their squares
	worlds           int64        // how many were tried
	out              bool         // given up
}

// explore gives each option its average result over many imagined worlds, the
// same ones for every option. natural is the option level 3 would choose. worlds
// is rounded up to a whole number of blocks.
func explore(b *belief, count, natural, worlds int, budget Budget, rng *rand.Rand, try tryOut) []Option {
	r := &search{belief: b, seed: rng.Uint64(), sums: make([]tallyOf, count), natural: natural, try: try, workers: budget.Workers}
	if r.workers <= 0 {
		r.workers = runtime.NumCPU()
	}
	if budget.Time > 0 {
		r.deadline = time.Now().Add(budget.Time)
	}
	blocks := (worlds + block - 1) / block
	if budget.hurry { // two stops to give up the hopeless options
		r.run(0, blocks/8)
		r.giveUp()
		r.run(blocks/8, blocks/2)
		r.giveUp()
		r.run(blocks/2, blocks)
	} else {
		r.run(0, blocks)
	}
	out := make([]Option, count)
	for i := range out {
		s := &r.sums[i]
		n := float64(s.worlds)
		out[i] = Option{Card: tarot.NoCard, Value: float64(s.score.Load()) / n,
			Win: float64(s.won.Load()) / n, Slam: float64(s.slam.Load()) / n}
		out[i].gain, out[i].doubt = s.lead()
	}
	return out
}

// search is one call to explore.
type search struct {
	*belief
	seed     uint64
	sums     []tallyOf
	natural  int
	try      tryOut
	workers  int
	deadline time.Time // zero if there is no limit
}

// lead is the average gain over the natural option, with its standard error.
func (s *tallyOf) lead() (gain, doubt float64) {
	n := float64(max(s.worlds, 1))
	gain = float64(s.gain.Load()) / n
	return gain, math.Sqrt(max(0, float64(s.squares.Load())/n-gain*gain) / n)
}

// run tries the options still in the race in the blocks from begin to end-1.
func (r *search) run(begin, end int) {
	var next, done atomic.Int64
	next.Store(int64(begin))
	var crash atomic.Pointer[any] // the first panic of a goroutine
	work := func() {
		defer func() {
			if p := recover(); p != nil {
				crash.CompareAndSwap(nil, &p)
			}
		}()
		for {
			i := next.Add(1) - 1
			// The very first block is always played: there must be an answer.
			if int(i) >= end || i > 0 && !r.deadline.IsZero() && time.Now().After(r.deadline) {
				return
			}
			// Each block has its own generator, so the draw does not depend on
			// which goroutine does the work.
			r.exploreBlock(tarot.NewRand(r.seed + uint64(i)))
			done.Add(block)
		}
	}
	var wg sync.WaitGroup
	for range r.workers {
		wg.Go(work)
	}
	wg.Wait()
	// A panic in a goroutine would close the whole application. In the goroutine of
	// the caller, the game can catch it and play another card (see game.protect).
	if p := crash.Load(); p != nil {
		panic(*p)
	}
	for i := range r.sums {
		if !r.sums[i].out {
			r.sums[i].worlds += done.Load()
		}
	}
}

// giveUp stops trying the options that are worse than the natural one, almost
// certainly: the time is better spent on the others.
func (r *search) giveUp() {
	for i := range r.sums {
		if gain, doubt := r.sums[i].lead(); r.sums[i].worlds > 0 && gain+2.5*doubt < 0 {
			r.sums[i].out = true
		}
	}
}

// exploreBlock tries the options in a few worlds.
func (r *search) exploreBlock(rng *rand.Rand) {
	sums := r.sums
	c := r.newChain(rng)
	c.walk(warmUp)
	for range block {
		c.walk(between)
		w := c.world
		w[r.o.Seat] = r.o.Hand
		var m moods
		for s := range r.o.Players {
			for c := range m[s] {
				m[s][c] = float32(rng.NormFloat64() * temper)
			}
		}
		reference := r.tryOne(&w, &m, r.natural)
		for i := range sums {
			if sums[i].out {
				continue
			}
			result := reference
			if i != r.natural {
				result = r.tryOne(&w, &m, i)
			}
			sums[i].add(result, reference)
		}
	}
}

// result is how one simulated deal ended for the player.
type result struct {
	score int
	slam  bool // their side made every trick
}

// tryOne plays one option in one world.
func (r *search) tryOne(w *world, m *moods, option int) result {
	sim, ok := r.try(w, m, option)
	if !ok {
		return result{}
	}
	tricks := sim.AttackTricks()
	if !sim.IsAttack(r.o.Seat) {
		tricks = sim.TricksDone() - tricks
	}
	return result{sim.Score(r.o.Seat), tricks == sim.TricksDone()}
}

// add counts one result.
func (s *tallyOf) add(r, reference result) {
	s.score.Add(int64(r.score))
	if r.score > 0 {
		s.won.Add(1)
	}
	if r.slam {
		s.slam.Add(1)
	}
	gain := int64(r.score - reference.score)
	s.gain.Add(gain)
	s.squares.Add(gain * gain)
}
