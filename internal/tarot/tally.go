package tarot

// sideMask is the attack as a set of seats: bit s is 1 if seat s attacks.
type sideMask uint8

// attackOf returns the side made of the taker and the partner (-1 for none).
func attackOf(taker, partner int) sideMask {
	var m sideMask
	if taker >= 0 {
		m |= 1 << taker
	}
	if partner >= 0 {
		m |= 1 << partner
	}
	return m
}

// has tells whether a seat is in the attack.
func (m sideMask) has(seat int) bool { return m>>seat&1 == 1 }

// tally counts what the attack wins, trick after trick. It is shared by the
// real deal and by the simulations of the computer players, so that both always
// agree. It holds no pointer: copying it is cheap and safe.
type tally struct {
	attack      sideMask
	total, done int     // number of tricks in the deal, and already played
	won         int     // tricks won by the attack
	points      Half    // cards won by the attack; the Excuse counts as won with its trick
	oudlers     CardSet // oudlers won by the attack, same remark

	excuseSeat   int  // who played the Excuse, -1 if nobody yet
	excuseTrick  int  // in which trick (0 for the first)
	excuseAttack bool // was that trick won by the attack?
	petitTrick   int  // in which trick the Petit was played, -1 if none yet
	petitWinner  int  // who won that trick
}

// newTally starts a count. pile is the discard or the hidden dog, given to the
// attack from the start except in a Garde contre.
func newTally(attack sideMask, tricks int, bid Bid, pile CardSet) tally {
	t := tally{attack: attack, total: tricks, excuseSeat: -1, petitTrick: -1, petitWinner: -1}
	if bid != GardeContre {
		t.points = pile.Points()
		t.oudlers = pile.Intersect(SetOf(Petit, TwentyOne, Excuse))
	}
	return t
}

// tricksOf returns the number of tricks won so far by the side of a seat.
func (t *tally) tricksOf(seat int) int {
	if t.attack.has(seat) {
		return t.won
	}
	return t.done - t.won
}

// winnerOf returns who takes a complete trick. It is the ordinary winner,
// except that in the last trick the Excuse wins if the side that plays it has
// won every trick before.
func (t *tally) winnerOf(plays []Play) int {
	if t.done == t.total-1 {
		for _, p := range plays {
			if p.Card == Excuse && t.tricksOf(p.Seat) == t.done {
				return p.Seat
			}
		}
	}
	return TrickWinner(plays)
}

// add records a complete trick and returns the seat that wins it.
func (t *tally) add(plays []Play) int {
	winner := t.winnerOf(plays)
	attack := t.attack.has(winner)
	for _, p := range plays {
		if attack {
			t.points += p.Card.Value()
		}
		if !p.Card.IsOudler() {
			continue
		}
		if attack {
			t.oudlers.Add(p.Card)
		}
		switch p.Card {
		case Excuse:
			t.excuseSeat, t.excuseTrick, t.excuseAttack = p.Seat, t.done, attack
		case Petit:
			t.petitTrick, t.petitWinner = t.done, winner
		}
	}
	t.done++
	if attack {
		t.won++
	}
	return winner
}

// excuseToAttack tells which side finally owns an Excuse that was played: the
// side that played it, unless that was in the last trick (without a slam) or
// that side has not won a single trick in the whole deal.
func (t *tally) excuseToAttack() bool {
	own := t.attack.has(t.excuseSeat)
	mine := t.tricksOf(t.excuseSeat)
	last := t.excuseTrick == t.total-1
	if t.done == t.total && (mine == 0 || last && mine < t.total) {
		return !own
	}
	return own
}

// settled returns the points and oudlers of the attack once the Excuse is with
// its final owner. When it leaves the trick where it was played, a card worth
// one half-point goes the other way: a move of 9-1 half-points.
func (t *tally) settled() (Half, CardSet) {
	points, oudlers := t.points, t.oudlers
	if t.excuseSeat < 0 {
		return points, oudlers
	}
	switch toAttack := t.excuseToAttack(); {
	case toAttack && !t.excuseAttack:
		points += Excuse.Value() - 1
		oudlers.Add(Excuse)
	case !toAttack && t.excuseAttack:
		points -= Excuse.Value() - 1
		oudlers.Remove(Excuse)
	}
	return points, oudlers
}

// petitAuBout returns +1 if the attack wins the bonus of the Petit played at
// the end, -1 if the defence does, 0 otherwise. "At the end" is the last trick,
// or the one before when the attack makes a slam by finishing with the Excuse.
func (t *tally) petitAuBout() int {
	if t.petitTrick < 0 {
		return 0
	}
	slamWithExcuse := t.won == t.total && t.excuseTrick == t.total-1 &&
		t.excuseSeat >= 0 && t.attack.has(t.excuseSeat)
	switch {
	case t.petitTrick == t.total-1, t.petitTrick == t.total-2 && slamWithExcuse:
		if t.attack.has(t.petitWinner) {
			return 1
		}
		return -1
	}
	return 0
}
