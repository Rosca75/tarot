package ai

import (
	"strings"
	"testing"

	"tarot/internal/tarot"
)

// smallBudget keeps the tests of level 4 fast, and independent of the clock.
var smallBudget = Budget{Worlds: 24, Setup: 24, Workers: 2}

// set turns "S1 T5 EX" into a set of cards. It panics on a typo.
func set(names string) tarot.CardSet {
	var s tarot.CardSet
	for _, name := range strings.Fields(names) {
		c, err := tarot.ParseCard(name)
		if err != nil {
			panic(err)
		}
		s.Add(c)
	}
	return s
}

// one reads a single card.
func one(name string) tarot.Card { return set(name).Lowest() }

// check stops the test on an error.
func check(t testing.TB, err error) {
	t.Helper()
	if err != nil {
		t.Fatal(err)
	}
}

// act asks a player for the expected action and carries it out: any illegal
// answer fails the test.
func act(t testing.TB, d *tarot.Deal, players []Player) {
	t.Helper()
	seat := d.Turn()
	if d.Phase() == tarot.TrickDone {
		_, err := d.CollectTrick()
		check(t, err)
		return
	}
	o, p := d.Observe(seat), players[seat]
	switch d.Phase() {
	case tarot.Bidding:
		check(t, d.Bid(seat, p.Bid(o)))
	case tarot.Calling:
		check(t, d.Call(seat, p.Call(o)))
	case tarot.Discarding:
		cards, chelem := p.Discard(o)
		check(t, d.Discard(seat, cards, chelem))
	case tarot.Announcing:
		check(t, d.Announce(seat, p.Announce(o)))
	case tarot.Playing:
		c, handful := p.Play(o)
		check(t, d.Play(seat, c, handful))
	}
}

// whole plays a complete deal with one level per seat, and returns it.
func whole(t testing.TB, n int, seed uint64, level func(seat int) Level) *tarot.Deal {
	t.Helper()
	d := tarot.NewDeal(n, int(seed)%n, tarot.NewRand(seed))
	var players []Player
	for s := range n {
		players = append(players, NewWithBudget(level(s), tarot.NewRand(seed*8+uint64(s)), smallBudget))
	}
	for !d.Over() {
		act(t, d, players)
	}
	return d
}

// same gives every seat the same level.
func same(l Level) func(int) Level { return func(int) Level { return l } }

// situation describes a position by its important cards; build fills in the rest.
type situation struct {
	players int
	taker   int
	called  string
	bid     tarot.Bid
	hands   []string // the cards that matter; the rest is drawn from hearts, diamonds and clubs
	played  string   // "seat:card" in order; whole tricks are collected
	seed    uint64
}

// beforeDiscard returns what the taker sees with the dog in hand.
func (s situation) beforeDiscard(t *testing.T) tarot.Observation {
	t.Helper()
	d := s.deal(t)
	return d.Observe(s.taker)
}

// deal deals the cards and carries out the bidding and the call.
func (s situation) deal(t *testing.T) *tarot.Deal {
	t.Helper()
	rng := tarot.NewRand(s.seed + 1)
	r := tarot.Rules{Players: s.players}
	free := tarot.AllCards()
	for _, h := range s.hands {
		free = free.Minus(set(h))
	}
	small := free.Minus(tarot.SuitCards(tarot.Trumps)).Minus(tarot.SuitCards(tarot.Spades)).Minus(fourOf(tarot.King))
	hands := make([][]tarot.Card, s.players)
	for i := range hands {
		if i < len(s.hands) {
			hands[i] = set(s.hands[i]).Cards()
		}
		for len(hands[i]) < r.HandSize() {
			if small.IsEmpty() {
				t.Fatal("name more cards")
			}
			c := small.Nth(rng.IntN(small.Len()))
			small.Remove(c)
			free.Remove(c)
			hands[i] = append(hands[i], c)
		}
	}
	leader := 0
	if s.played != "" {
		leader = int(s.played[0] - '0')
	}
	d, err := tarot.NewDealFrom(s.players, (leader+s.players-1)%s.players, hands, free.Cards())
	check(t, err)
	bid := s.bid
	if bid == tarot.Pass {
		bid = tarot.GardeSans // no discard: the hands stay as written
	}
	for d.Phase() == tarot.Bidding {
		if d.Turn() == s.taker {
			check(t, d.Bid(s.taker, bid))
		} else {
			check(t, d.Bid(d.Turn(), tarot.Pass))
		}
	}
	if s.players == 5 {
		check(t, d.Call(s.taker, one(s.called)))
	}
	return d
}

// build adds the discard, chosen by level 3, and plays the given cards.
func (s situation) build(t *testing.T) *tarot.Deal {
	t.Helper()
	d, rng := s.deal(t), tarot.NewRand(s.seed)
	if d.Phase() == tarot.Discarding {
		cards, _ := New(Espresso, rng).Discard(d.Observe(s.taker))
		check(t, d.Discard(s.taker, cards, false))
	} else {
		check(t, d.Announce(s.taker, false))
	}
	for _, move := range strings.Fields(s.played) {
		if d.Phase() == tarot.TrickDone {
			_, err := d.CollectTrick()
			check(t, err)
		}
		check(t, d.Play(int(move[0]-'0'), one(move[2:]), tarot.NoPoignee))
	}
	return d
}
