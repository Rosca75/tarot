package ai

import (
	"encoding/json"
	"flag"
	"math"
	"math/rand/v2"
	"os"
	"strings"
	"sync"
	"testing"

	"tarot/internal/tarot"
)

// The fit_*_test.go files are the workshop where weights.json is made. They do
// not check the program: they only run when asked for, and never go into the
// application. docs/04-AI-LEVELS.md explains how to use them. Example:
//
//	go test ./internal/ai -run Fit -v -fit play -players 4 -minutes 5 -out /tmp/w.json
var (
	fitWhat    = flag.String("fit", "", "what to do: learn play, hand or call; or duel")
	fitPlayers = flag.Int("players", 0, "number of players, 0 for all")
	fitFrom    = flag.String("from", "", "file of weights to start from (default: those of the program)")
	fitOther   = flag.String("against", "", "duel: file of weights of the opponent")
	fitPool    = flag.String("pool", "", "play: old files of weights to train against, separated by commas")
	fitOut     = flag.String("out", "", "file to write")
	fitMinutes = flag.Float64("minutes", 1, "play: time to spend on each number of players")
	fitRate    = flag.Float64("rate", 0.002, "play: size of the steps")
	fitSharp   = flag.Float64("sharp", 4, "play: how decided the student is; too small, it learns to hesitate")
	fitDeals   = flag.Int("deals", 200000, "hand, call and duel: number of deals")
	fitSeed    = flag.Uint64("fitseed", 1, "seed")
	fitWorkers = flag.Int("workers", 2, "goroutines")
)

func TestFit(t *testing.T) {
	if *fitWhat == "" {
		t.Skip("only with -fit")
	}
	if *fitFrom != "" {
		readTables(t, *fitFrom, learnt)
	}
	for n := 3; n <= 5; n++ {
		if *fitPlayers != 0 && *fitPlayers != n {
			continue
		}
		switch *fitWhat {
		case "play":
			fitPlay(t, n)
		case "hand":
			fitHands(t, n)
		case "duel":
			duel(t, n)
		case "call":
			if n == 5 {
				fitCall(t)
			}
		}
	}
	if *fitOut != "" {
		data, err := json.Marshal(learnt)
		check(t, err)
		check(t, os.WriteFile(*fitOut, data, 0o644))
	}
}

func readTables(t *testing.T, name string, into *tables) {
	t.Helper()
	data, err := os.ReadFile(name)
	check(t, err)
	check(t, json.Unmarshal(data, into))
}

// readPool reads the old opponents. A student who only meets itself learns to
// beat its own habits, and forgets how to beat the others.
func readPool(t *testing.T) (pool []tables) {
	if *fitPool == "" {
		return nil
	}
	for _, name := range strings.Split(*fitPool, ",") {
		pool = append(pool, tables{})
		readTables(t, name, &pool[len(pool)-1])
	}
	return pool
}

// inParallel shares work between goroutines and waits for them.
func inParallel(work func(worker int, rng *rand.Rand)) {
	var wg sync.WaitGroup
	for i := range *fitWorkers {
		wg.Go(func() { work(i, tarot.NewRand(*fitSeed*7919+uint64(i))) })
	}
	wg.Wait()
}

// duel compares the card play of two files of weights on the same deals: the
// first one attacks against the second, then the other way round.
func duel(t *testing.T, n int) {
	var other tables
	readTables(t, *fitOther, &other)
	a, b := &learnt.Play[n-3], &other.Play[n-3]
	var mu sync.Mutex
	total, squares := 0.0, 0.0
	inParallel(func(_ int, rng *rand.Rand) {
		sum, sq := 0.0, 0.0
		for range *fitDeals / *fitWorkers {
			s, dog := practiceDeal(n, rng)
			diff := 0
			for side, pair := range [2][2]*playWeights{{a, b}, {b, a}} {
				g := start(s, dog)
				g.books = pair
				g.finish()
				diff += g.sim.PerDefender() / s.Bid.Multiplier() * (1 - 2*side)
			}
			sum += float64(diff)
			sq += float64(diff * diff)
		}
		mu.Lock()
		defer mu.Unlock()
		total, squares = total+sum, squares+sq
	})
	m := float64(*fitDeals)
	mean := total / m
	t.Logf("%d players: %+.2f points per defender at multiplier 1 (± %.2f)", n, mean, math.Sqrt((squares/m-mean*mean)/m))
}

// practiceDeal deals until a hand is worth playing, and returns the game before
// the first trick, with the original dog. The best hand takes, more or less.
func practiceDeal(n int, rng *rand.Rand) (tarot.SimSetup, tarot.CardSet) {
	for {
		d := tarot.NewDeal(n, rng.IntN(n), rng)
		if taker, value := bestHand(d, 8, rng); value > -18 {
			return practiceSetup(d, taker, tarot.Garde, rng)
		}
	}
}

// bestHand finds who should take, with an error of judgement of the given size.
func bestHand(d *tarot.Deal, blur float64, rng *rand.Rand) (seat int, value float64) {
	seat, value = -1, math.Inf(-1)
	if d.Cancelled() {
		return seat, value
	}
	for s := range d.Players() {
		if v := learnt.Hand[d.Players()-3].valueOf(d.Hand(s), d.Players()) + rng.NormFloat64()*blur; v > value {
			seat, value = s, v
		}
	}
	return seat, value
}

// practiceSetup carries out the call and the discard of the taker, with a bit of
// variety in the discards. It also returns the original dog.
func practiceSetup(d *tarot.Deal, taker int, bid tarot.Bid, rng *rand.Rand) (tarot.SimSetup, tarot.CardSet) {
	w := wholeWorld(d)
	keep := learnt.Keep[d.Players()-3]
	for i := range keep {
		keep[i] += rng.NormFloat64() * 1.5
	}
	return open(d.Players(), d.Dealer(), &w, taker, bid, tarot.NoCard, &keep), d.Dog()
}

// wholeWorld copies all the cards of a real deal.
func wholeWorld(d *tarot.Deal) world {
	w := world{hiddenPile: d.Dog()}
	for s := range d.Players() {
		w[s] = d.Hand(s)
	}
	return w
}
