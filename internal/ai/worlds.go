package ai

import (
	"math/bits"
	"math/rand/v2"

	"tarot/internal/tarot"
)

// A world is a complete guess about the hidden cards: who holds what. The
// guesses always respect the certain facts of tarot.Constraints.

// hiddenPile is the index, after the seats, of the cards that are in nobody's
// hand: a hidden dog or a secret discard.
const hiddenPile = tarot.MaxPlayers

// holders is the number of places where an unseen card can be.
const holders = tarot.MaxPlayers + 1

// world gives the cards of each seat, then the hidden pile.
type world [holders]tarot.CardSet

// puzzle is what is needed to deal worlds: how many cards each holder has, which
// ones for sure, and who may hold each of the others.
type puzzle struct {
	must  world
	can   world
	room  [holders]int          // cards to receive on top of must
	loose []tarot.Card          // cards that could be in several places, hardest first
	where [tarot.DeckSize]uint8 // by card: bit h is 1 if holder h may have it
}

// newPuzzle reads the facts of an observation.
func newPuzzle(o *tarot.Observation) *puzzle {
	c := o.Constraints()
	p := new(puzzle)
	placed := tarot.CardSet{}
	for s := range o.Players {
		p.must[s], p.can[s] = c.Seats[s].Must, c.Seats[s].Can
		p.room[s] = c.Seats[s].Count - p.must[s].Len()
		placed = placed.Union(p.must[s])
	}
	p.can[hiddenPile], p.room[hiddenPile] = c.HiddenCan, c.HiddenCount
	free := c.Unseen.Minus(placed)
	for rest := free; !rest.IsEmpty(); {
		card := rest.Pop()
		for h := range holders {
			if h != o.Seat && p.room[h] > 0 && p.can[h].Has(card) {
				p.where[card] |= 1 << h
			}
		}
	}
	// The cards with the fewest possible places are dealt first.
	for places := 0; places <= holders; places++ {
		for rest := free; !rest.IsEmpty(); {
			if card := rest.Pop(); bits.OnesCount8(p.where[card]) == places {
				p.loose = append(p.loose, card)
			}
		}
	}
	return p
}

// deal invents one world. The likelihood of the bids and of the cards played is
// taken into account later (see belief).
func (p *puzzle) deal(rng *rand.Rand) world {
	w, room := p.must, p.room
	order := append([]tarot.Card(nil), p.loose...)
	p.shuffleGroups(order, rng)
	for _, card := range order {
		total := 0
		for h := range holders {
			if p.where[card]>>h&1 == 1 {
				total += room[h]
			}
		}
		if total == 0 {
			p.makeRoom(&w, &room, card)
			continue
		}
		pick := rng.IntN(total)
		for h := range holders {
			if p.where[card]>>h&1 == 0 {
				continue
			}
			if pick -= room[h]; pick < 0 {
				w[h].Add(card)
				room[h]--
				break
			}
		}
	}
	return w
}

// shuffleGroups mixes the cards that have the same number of possible places.
func (p *puzzle) shuffleGroups(order []tarot.Card, rng *rand.Rand) {
	for start := 0; start < len(order); {
		end := start
		places := bits.OnesCount8(p.where[order[start]])
		for end < len(order) && bits.OnesCount8(p.where[order[end]]) == places {
			end++
		}
		group := order[start:end]
		rng.Shuffle(len(group), func(i, j int) { group[i], group[j] = group[j], group[i] })
		start = end
	}
}

// makeRoom places a card whose possible holders are all full. It looks for a
// chain of moves: the card pushes another one out of a hand, which goes to a
// second hand, and so on until a hand with room. Such a chain always exists,
// because the real deal is a solution.
func (p *puzzle) makeRoom(w *world, room *[holders]int, card tarot.Card) {
	var pushed [holders]tarot.Card // the card that wants to enter each holder
	var from [holders]int          // where that card comes from, -1 for the first
	queue, visited := make([]int, 0, holders), uint8(0)
	enter := func(c tarot.Card, origin int) {
		for h := range holders {
			if p.where[c]>>h&1 == 1 && visited>>h&1 == 0 {
				visited |= 1 << h
				pushed[h], from[h] = c, origin
				queue = append(queue, h)
			}
		}
	}
	enter(card, -1)
	for i := 0; i < len(queue); i++ {
		h := queue[i]
		if room[h] > 0 {
			room[h]--
			for h >= 0 { // walk the chain back, moving each card
				c, origin := pushed[h], from[h]
				w[h].Add(c)
				if origin >= 0 {
					w[origin].Remove(c)
				}
				h = origin
			}
			return
		}
		for rest := w[h].Minus(p.must[h]); !rest.IsEmpty(); {
			enter(rest.Pop(), h)
		}
	}
}

// swap proposes to exchange two loose cards between their holders. ok is false
// if the draw is not a possible exchange.
func (p *puzzle) swap(w *world, rng *rand.Rand) (next world, a, b int, ok bool) {
	x, y := p.loose[rng.IntN(len(p.loose))], p.loose[rng.IntN(len(p.loose))]
	a, b = w.holder(x), w.holder(y)
	if a < 0 || b < 0 || a == b || p.where[x]>>b&1 == 0 || p.where[y]>>a&1 == 0 {
		return *w, a, b, false
	}
	next = *w
	next[a].Remove(x)
	next[b].Remove(y)
	next[a].Add(y)
	next[b].Add(x)
	return next, a, b, true
}

// holder finds who has a card, -1 if it is not in the world.
func (w *world) holder(c tarot.Card) int {
	for h := range w {
		if w[h].Has(c) {
			return h
		}
	}
	return -1
}

// partner returns the seat that holds the called card, or -1 (taker alone, or
// fewer than five players). played tells who already played it, if anybody.
func (w *world) partner(o *tarot.Observation) int {
	if o.Players < 5 || o.Taker < 0 {
		return -1
	}
	if o.Partner >= 0 {
		return o.Partner
	}
	for s := range o.Players {
		if s != o.Taker && w[s].Has(o.Called) {
			return s
		}
	}
	return -1
}
