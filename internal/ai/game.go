package ai

import "tarot/internal/tarot"

// game is a simulated deal, with the memory shared by its players. Like
// tarot.Sim it is a plain value: "copy := g" gives an independent game.
type game struct {
	sim            tarot.Sim
	mem            memory
	table          table
	players        int
	taker, partner int // partner is -1 if the taker is alone
	called         tarot.Card
	chelem         bool            // the taker announced a slam
	left           int             // tricks left, current one included
	books          [2]*playWeights // how the attack and the defence play
	pile           tarot.CardSet   // discard, which the taker knows; empty for a hidden dog
	moods          *moods          // nil when everybody plays exactly like the policy
}

// moods gives each card of each seat a small bonus or penalty, drawn at random.
// Real opponents do not all think alike: with moods, level 4 does not count on
// everybody playing exactly as level 3 would.
type moods [tarot.MaxPlayers][tarot.DeckSize]float32

// view describes the decision of the player whose turn it is.
func (g *game) view(v *view) {
	seat := g.sim.Turn()
	v.players, v.seat, v.taker, v.called, v.left = g.players, seat, g.taker, g.called, g.left
	v.chelem = g.chelem
	v.hand, v.legal, v.trick, v.mem = g.sim.Hands[seat], g.sim.Legal(), g.sim.Trick(), &g.mem
	v.mood = nil
	if g.moods != nil {
		v.mood = &g.moods[seat]
	}
	v.role = roleDefender
	v.unseen = tarot.AllCards().Minus(g.mem.seen).Minus(v.hand)
	switch seat {
	case g.taker:
		v.role = roleTaker
		v.unseen = v.unseen.Minus(g.pile)
	case g.partner:
		v.role = rolePartner
	}
	v.book = g.books[0]
	if v.role == roleDefender {
		v.book = g.books[1]
	}
}

// play puts a card on the table of the simulated game.
func (g *game) play(c tarot.Card) {
	p := tarot.Play{Seat: g.sim.Turn(), Card: c}
	g.mem.note(&g.table, p, g.taker)
	g.table.add(p)
	if c == g.called {
		g.mem.called = true
	}
	if winner := g.sim.Play(c); winner >= 0 {
		g.mem.endTrick(winner)
		g.left--
		g.table = readTable(nil)
	}
}

// finish lets the policy play for everybody until the end.
func (g *game) finish() {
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
		g.play(v.pick())
	}
}

// start prepares a simulated game before the first trick. dog is only used if the
// contract shows it.
func start(s tarot.SimSetup, dog tarot.CardSet) game {
	g := game{
		sim: tarot.NewSimFrom(s), mem: newMemory(), table: readTable(nil),
		players: s.Players, taker: s.Taker, partner: s.Partner, called: s.Called, chelem: s.Chelem,
		left: tarot.Rules{Players: s.Players}.HandSize(),
	}
	g.books[0] = &learnt.Play[s.Players-3]
	g.books[1] = g.books[0]
	if s.Players < 5 {
		g.partner, g.called, g.mem.called = -1, tarot.NoCard, true
	}
	if s.Bid.ShowsDog() {
		g.pile = s.Pile
		g.mem.start(dog, s.Pile.OfSuit(tarot.Trumps))
		g.mem.called = g.mem.called || dog.Has(s.Called)
	}
	return g
}

// resume continues the game seen in an observation with imagined hands.
func resume(o *tarot.Observation, m *memory, hands [tarot.MaxPlayers]tarot.CardSet, partner int) game {
	g := game{
		sim: tarot.NewSim(o, hands, partner), mem: *m, table: readTable(o.Trick.Plays),
		players: o.Players, taker: o.Taker, partner: partner, called: o.Called, chelem: o.Chelem,
		left: o.Rules().HandSize() - len(o.Tricks),
	}
	g.books[0] = &learnt.Play[o.Players-3]
	g.books[1] = g.books[0]
	if o.Contract.ShowsDog() {
		g.pile = tarot.AllCards().Minus(o.Played())
		for s := range o.Players {
			g.pile = g.pile.Minus(hands[s])
		}
	}
	return g
}

// seen is the decision of the player who holds an observation.
func seen(o *tarot.Observation, m *memory) view {
	v := view{
		players: o.Players, seat: o.Seat, taker: o.Taker, called: o.Called, role: roleDefender,
		hand: o.Hand, legal: o.LegalCards, unseen: o.Unseen(), trick: o.Trick.Plays, mem: m,
		chelem: o.Chelem, left: o.Rules().HandSize() - len(o.Tricks), book: &learnt.Play[o.Players-3],
	}
	switch {
	case o.Seat == o.Taker:
		v.role = roleTaker
	case o.IAmPartner:
		v.role = rolePartner
	}
	return v
}
