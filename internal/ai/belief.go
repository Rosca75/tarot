package ai

import (
	"math"
	"math/rand/v2"

	"tarot/internal/tarot"
)

// belief judges how believable an imagined world is, from what the others did:
// a player who passed has no monster hand, one who led a small heart probably
// had a reason to. This is what a good player calls reading the game.
type belief struct {
	o       *tarot.Observation
	puzzle  *puzzle
	played  [tarot.MaxPlayers]tarot.CardSet // cards already played by each seat
	moments [tarot.MaxPlayers][]moment
}

// moment is a past decision of another player, with what they could see then.
type moment struct {
	mem   memory
	trick []tarot.Play
	card  tarot.Card    // what they chose
	since tarot.CardSet // what they have played since, that card included
	left  int
}

// How much we trust the model of the other players.
const (
	decided  = 4.0  // how much a small difference between two cards matters to them
	stray    = 0.12 // chance that a player does something the model does not expect
	stubborn = 9.0  // width, in half-points, of the doubt about a bid
)

// newBelief goes back over the bidding and the tricks.
func newBelief(o *tarot.Observation) *belief {
	b := &belief{o: o, puzzle: newPuzzle(o)}
	mem := newMemory()
	mem.start(o.Dog, o.DiscardedTrumps)
	mem.called = o.Players < 5 || o.DogShown && o.Dog.Has(o.Called)
	left := o.Rules().HandSize()
	for i := range o.Tricks {
		b.replay(&mem, o.Tricks[i].Plays, left)
		mem.endTrick(o.Tricks[i].Winner)
		left--
	}
	b.replay(&mem, o.Trick.Plays, left)
	for s := range b.moments {
		since := tarot.CardSet{}
		for i := len(b.moments[s]) - 1; i >= 0; i-- {
			since.Add(b.moments[s][i].card)
			b.moments[s][i].since = since
		}
	}
	return b
}

// replay records the decisions made in one trick.
func (b *belief) replay(mem *memory, plays []tarot.Play, left int) {
	t := readTable(nil)
	for i, p := range plays {
		if p.Seat != b.o.Seat {
			b.moments[p.Seat] = append(b.moments[p.Seat], moment{mem: *mem, trick: plays[:i], card: p.Card, left: left})
		}
		mem.note(&t, p, b.o.Taker)
		t.add(p)
		if p.Card == b.o.Called {
			mem.called = true
		}
		b.played[p.Seat].Add(p.Card)
	}
}

// chain produces imagined worlds one after the other. It starts from a random
// world and changes it by small exchanges: each one is kept if it makes the world
// more believable, and sometimes even if not. In the long run, worlds come up in
// proportion to how likely they are (this is the Metropolis algorithm).
type chain struct {
	*belief
	world world
	parts [holders]float64 // opinion about each seat, see judge
	rng   *rand.Rand
}

// newChain deals the first world.
func (b *belief) newChain(rng *rand.Rand) *chain {
	c := &chain{belief: b, world: b.puzzle.deal(rng), rng: rng}
	for s := range b.o.Players {
		c.parts[s] = b.judge(s, &c.world)
	}
	return c
}

// walk tries a number of exchanges.
func (c *chain) walk(steps int) {
	if len(c.puzzle.loose) < 2 {
		return
	}
	for range steps {
		next, x, y, ok := c.puzzle.swap(&c.world, c.rng)
		if !ok {
			continue
		}
		parts := c.parts
		if x == hiddenPile || y == hiddenPile {
			c.rejudge(&parts, c.o.Taker, &next)
		}
		c.rejudge(&parts, x, &next)
		c.rejudge(&parts, y, &next)
		gain := 0.0
		for s := range c.o.Players {
			gain += parts[s] - c.parts[s]
		}
		if gain >= 0 || c.rng.Float64() < math.Exp(gain) {
			c.world, c.parts = next, parts
		}
	}
}

// rejudge updates the opinion about one holder.
func (b *belief) rejudge(parts *[holders]float64, seat int, w *world) {
	if seat >= 0 && seat < b.o.Players {
		parts[seat] = b.judge(seat, w)
	}
}

// judge returns the logarithm of the chance that a seat, with the hand it has in
// this world, would have done all it did.
func (b *belief) judge(seat int, w *world) float64 {
	if seat == b.o.Seat {
		return 0
	}
	sum := b.judgeBid(seat, w)
	for i := range b.moments[seat] {
		sum += b.judgePlay(seat, &b.moments[seat][i], w)
	}
	return sum
}

// pile is the discard of the taker in this world (empty if there is none).
func (b *belief) pile(w *world) tarot.CardSet {
	if !b.o.Contract.ShowsDog() || !b.o.Discarded {
		return tarot.CardSet{}
	}
	return w[hiddenPile].Union(b.o.DiscardedTrumps)
}

// judgeBid compares the hand a seat was dealt with what it said.
func (b *belief) judgeBid(seat int, w *world) float64 {
	hand := w[seat].Union(b.played[seat])
	sum := 0.0
	if seat == b.o.Taker && b.o.DogShown {
		pile := b.pile(w)
		if !pile.IsEmpty() {
			sum = b.judgeDiscard(hand, pile)
		}
		hand = hand.Union(pile).Minus(b.o.Dog)
	}
	best := tarot.Pass
	for _, e := range b.o.Bids {
		if e.Seat == seat {
			return sum + math.Log(0.04+0.96*bidChance(hand, b.o.Players, best, e.Bid))
		}
		best = max(best, e.Bid)
	}
	return sum
}

// judgeDiscard compares the discard with what the taker could throw best.
func (b *belief) judgeDiscard(kept, pile tarot.CardSet) float64 {
	keep := &learnt.Keep[b.o.Players-3]
	return (keep.valueOf(kept, b.o.Players) + float64(pile.Points())) / 10
}

// judgePlay compares one card played with what the policy thinks of it.
func (b *belief) judgePlay(seat int, m *moment, w *world) float64 {
	v := view{
		players: b.o.Players, seat: seat, taker: b.o.Taker, called: b.o.Called, left: m.left,
		hand: w[seat].Union(m.since), trick: m.trick, mem: &m.mem, role: roleDefender,
		book: &learnt.Play[b.o.Players-3],
	}
	ban := tarot.NoCard
	if m.mem.tricks == 0 {
		ban = b.o.Called
	}
	v.legal = tarot.LegalPlays(v.hand, m.trick, ban)
	if !v.legal.Has(m.card) {
		return -20 // impossible with this hand
	}
	if v.legal.Len() == 1 {
		return 0
	}
	v.unseen = tarot.AllCards().Minus(m.mem.seen).Minus(v.hand)
	partner := w.partner(b.o)
	switch seat {
	case b.o.Taker:
		v.role = roleTaker
		v.unseen = v.unseen.Minus(b.pile(w))
	case partner:
		v.role = rolePartner
	}
	v.prepare()
	v.setPartner(partner)
	return math.Log(v.likelihood(m.card))
}

// likelihood is the chance that a player who thinks like the policy, but not
// always, plays this card.
func (v *view) likelihood(card tarot.Card) float64 {
	w := v.weights()
	top, sum, mine, count := math.Inf(-1), 0.0, 0.0, 0
	for rest := v.distinct(); !rest.IsEmpty(); {
		c := rest.Pop()
		s := float64(v.score(c, w)) * decided
		if s > top { // keep the numbers small: divide everything by the largest
			k := math.Exp(top - s)
			sum, mine, top = sum*k, mine*k, s
		}
		e := math.Exp(s - top)
		sum += e
		if c <= card { // the last one below the card is its equal, or itself
			mine = e
		}
		count++
	}
	return stray/float64(count) + (1-stray)*mine/sum
}
