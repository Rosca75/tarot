package main

import (
	"fmt"
	"sync"
	"time"

	"tarot/internal/ai"
	"tarot/internal/tarot"
)

// habits counts what the players of one level do.
type habits struct {
	bids      [5]int // by tarot.Bid
	made      [5]int // contracts won, by bid
	taken     [5]int // contracts played, by bid
	handfuls  int
	slams     int // announced
	slamsMade int // announced and made
	thinking  time.Duration
	decisions int
	slowest   time.Duration
}

// add merges two counts.
func (h *habits) add(o *habits) {
	for i := range h.bids {
		h.bids[i] += o.bids[i]
		h.made[i] += o.made[i]
		h.taken[i] += o.taken[i]
	}
	h.handfuls += o.handfuls
	h.slams += o.slams
	h.slamsMade += o.slamsMade
	h.thinking += o.thinking
	h.decisions += o.decisions
	h.slowest = max(h.slowest, o.slowest)
}

// results holds, for each hero and field, the average score of the hero in each
// deal (over the seats), and the habits of each level.
type results struct {
	options
	scores [][][]float64 // [hero][field][deal]
	habits [5]habits     // by level
	passed int           // deals where everybody passed
	played int
}

// compete plays all the deals, several at a time.
func (o options) compete() *results {
	r := &results{options: o, scores: make([][][]float64, len(o.heroes))}
	for h := range r.scores {
		r.scores[h] = make([][]float64, len(o.fields))
		for f := range r.scores[h] {
			r.scores[h][f] = make([]float64, o.deals)
		}
	}
	jobs := make(chan int)
	var wg sync.WaitGroup
	var mu sync.Mutex
	for range o.workers {
		wg.Go(func() {
			local := results{options: o, scores: r.scores} // each deal writes in its own box
			for i := range jobs {
				local.duplicate(i)
			}
			mu.Lock()
			defer mu.Unlock()
			for l := range r.habits {
				r.habits[l].add(&local.habits[l])
			}
			r.passed += local.passed
			r.played += local.played
		})
	}
	for i := range o.deals {
		jobs <- i
	}
	close(jobs)
	wg.Wait()
	return r
}

// duplicate plays one deal once per hero, field and seat of the hero.
func (r *results) duplicate(index int) {
	seed := (r.seed + uint64(index)) * 1000
	for ; deal(r.players, seed).Cancelled(); seed++ { // petit sec: take another one
	}
	for h, hero := range r.heroes {
		for f, field := range r.fields {
			total := 0
			for seat := range r.players {
				table := make([]ai.Level, r.players)
				for s := range table {
					table[s] = field
				}
				table[seat] = hero
				total += r.game(seed, table)[seat]
			}
			r.scores[h][f][index] = float64(total) / float64(r.players)
		}
	}
}

// deal returns the deal of a seed, always the same.
func deal(players int, seed uint64) *tarot.Deal {
	return tarot.NewDeal(players, int(seed/1000)%players, tarot.NewRand(seed))
}

// game plays one deal between the given levels and returns the scores.
func (r *results) game(seed uint64, table []ai.Level) []int {
	budget := ai.NormalBudget()
	budget.Workers, budget.Time = 1, 0 // one deal per processor is faster overall
	if r.worlds > 0 {
		budget.Worlds, budget.Setup = r.worlds, r.worlds*2
	}
	d := deal(r.players, seed)
	seats := make([]ai.Player, r.players)
	for s, level := range table {
		// The generator depends on the seat and the deal only, so that the players
		// who do not change make the same choices from one table to the next.
		seats[s] = ai.NewWithBudget(level, tarot.NewRand(seed*10+uint64(s)), budget)
	}
	for !d.Over() {
		if d.Phase() == tarot.TrickDone {
			must(d.CollectTrick())
			continue
		}
		level := table[d.Turn()]
		begin := time.Now()
		act(d, seats[d.Turn()], &r.habits[level])
		took := time.Since(begin)
		h := &r.habits[level]
		h.thinking += took
		h.slowest = max(h.slowest, took)
		h.decisions++
	}
	r.played++
	res := d.Result()
	if res == nil {
		r.passed++
		return make([]int, r.players)
	}
	h := &r.habits[table[res.Taker]]
	h.taken[res.Bid]++
	if res.Made {
		h.made[res.Bid]++
	}
	if res.Chelem.Announced {
		h.slams++
		if res.Chelem.Made {
			h.slamsMade++
		}
	}
	return res.Scores
}

// act asks a player for the action expected by the deal and carries it out.
func act(d *tarot.Deal, p ai.Player, h *habits) {
	seat := d.Turn()
	o := d.Observe(seat)
	var err error
	switch d.Phase() {
	case tarot.Bidding:
		bid := p.Bid(o)
		h.bids[bid]++
		err = d.Bid(seat, bid)
	case tarot.Calling:
		err = d.Call(seat, p.Call(o))
	case tarot.Discarding:
		cards, chelem := p.Discard(o)
		err = d.Discard(seat, cards, chelem)
	case tarot.Announcing:
		err = d.Announce(seat, p.Announce(o))
	case tarot.Playing:
		card, handful := p.Play(o)
		if handful != tarot.NoPoignee {
			h.handfuls++
		}
		err = d.Play(seat, card, handful)
	}
	must(0, err)
}

// must stops the program on an illegal action: it would be a bug of a level.
func must(_ any, err error) {
	if err != nil {
		panic(fmt.Sprintf("arena: %v", err))
	}
}
