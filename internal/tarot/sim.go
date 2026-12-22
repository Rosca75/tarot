package tarot

// Sim is a light version of Deal, for the simulations of the computer players:
// they imagine the hidden cards, then play thousands of games to the end. It
// checks nothing and allocates nothing. It is a plain value: "copy := sim" gives
// an independent game.
type Sim struct {
	Hands [MaxPlayers]CardSet // cards still held; read it freely, do not modify it

	players, taker, partner int
	turn                    int
	bid                     Bid
	called                  Card
	chelem                  bool
	poignees                int // sum of the handful bonuses
	n                       int // cards on the table
	table                   [MaxPlayers]Play
	t                       tally
}

// SimSetup describes a game about to start, with all the cards known.
type SimSetup struct {
	Players  int
	Leader   int // who leads the first trick
	Taker    int
	Partner  int // -1 if the taker is alone; ignored with 3 or 4 players
	Bid      Bid
	Called   Card // ignored with 3 or 4 players
	Chelem   bool
	Hands    [MaxPlayers]CardSet // after the discard
	Pile     CardSet             // discard, or hidden dog
	Poignees int                 // sum of the bonuses of the handfuls (0 is fine)
}

// NewSimFrom starts a simulation before the first trick. It serves to evaluate
// a bid, a call or a discard.
func NewSimFrom(s SimSetup) Sim {
	if s.Players < 5 {
		// The zero values left by a caller would mean "seat 0" and "ace of spades".
		s.Called, s.Partner = NoCard, -1
	}
	return Sim{
		Hands: s.Hands, players: s.Players, taker: s.Taker, partner: s.Partner,
		turn: s.Leader, bid: s.Bid, called: s.Called, chelem: s.Chelem, poignees: s.Poignees,
		t: newTally(attackOf(s.Taker, s.Partner), Rules{Players: s.Players}.HandSize(), s.Bid, s.Pile),
	}
}

// NewSim continues the game seen in an observation (phases playing and
// trickDone). hands are the cards imagined for every seat, the observer's own
// included; partner is the imagined partner (-1 for none). The cards that are
// neither played nor in a hand form the discard or the hidden dog.
func NewSim(o *Observation, hands [MaxPlayers]CardSet, partner int) Sim {
	pile := AllCards().Minus(o.Played())
	for s := range o.Players {
		pile = pile.Minus(hands[s])
	}
	bonus := 0
	for _, p := range o.Poignees {
		bonus += p.Level.Points()
	}
	sim := NewSimFrom(SimSetup{
		Players: o.Players, Leader: o.Turn, Taker: o.Taker, Partner: partner, Bid: o.Contract,
		Called: o.Called, Chelem: o.Chelem, Hands: hands, Pile: pile, Poignees: bonus,
	})
	for i := range o.Tricks {
		sim.t.add(o.Tricks[i].Plays)
	}
	sim.n = copy(sim.table[:], o.Trick.Plays)
	sim.collect()
	return sim
}

// Turn returns the seat that must play.
func (s *Sim) Turn() int { return s.turn }

// Trick returns the cards on the table. The list is only valid until the next Play.
func (s *Sim) Trick() []Play { return s.table[:s.n] }

// Done is true when all the tricks are played.
func (s *Sim) Done() bool { return s.t.done == s.t.total }

// TricksDone returns the number of finished tricks.
func (s *Sim) TricksDone() int { return s.t.done }

// IsAttack tells whether a seat is the taker or the (imagined) partner.
func (s *Sim) IsAttack(seat int) bool { return s.t.attack.has(seat) }

// Legal returns the cards the current player may play.
func (s *Sim) Legal() CardSet {
	ban := NoCard
	if s.t.done == 0 {
		ban = s.called
	}
	return LegalPlays(s.Hands[s.turn], s.table[:s.n], ban)
}

// Play puts a card on the table for the current player; it must come from
// Legal. A complete trick is collected at once: the function then returns its
// winner, otherwise -1.
func (s *Sim) Play(c Card) int {
	s.Hands[s.turn].Remove(c)
	s.table[s.n] = Play{Seat: s.turn, Card: c}
	s.n++
	s.turn++
	if s.turn == s.players {
		s.turn = 0
	}
	return s.collect()
}

// collect gives a complete trick to its winner.
func (s *Sim) collect() int {
	if s.n < s.players {
		return -1
	}
	s.turn = s.t.add(s.table[:s.n])
	s.n = 0
	return s.turn
}

// AttackPoints returns the points of the attack so far, discard (or hidden dog)
// included, and the oudlers it holds.
func (s *Sim) AttackPoints() (Half, CardSet) { return s.t.settled() }

// AttackTricks returns the number of tricks won by the attack.
func (s *Sim) AttackTricks() int { return s.t.won }

// PerDefender returns the score of the finished game seen from the attack: what
// each defender pays. Meaningless before Done.
func (s *Sim) PerDefender() int {
	r := settle(&s.t, s.bid, s.chelem, s.poignees)
	return r.PerDefender
}

// Score returns the score of one seat in the finished game.
func (s *Sim) Score(seat int) int {
	return s.PerDefender() * share(s.players, seat, s.taker, s.partner)
}
