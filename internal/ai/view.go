package ai

import "tarot/internal/tarot"

// Roles of a player in a deal. The good moves are not the same.
const (
	roleTaker = iota
	rolePartner
	roleDefender
	roleCount
)

// view is a decision to make, as one player sees it: their hand, the table and
// what they remember. It is built either from an observation (a real move) or
// from a simulated game; the policy cannot tell the difference.
type view struct {
	players, seat, taker int
	role                 int
	hand, legal          tarot.CardSet
	unseen               tarot.CardSet // cards whose place this player does not know
	shown                tarot.CardSet // among them, those that the taker certainly holds
	trick                []tarot.Play
	table                table
	mem                  *memory
	book                 *playWeights // what this player learnt
	called               tarot.Card
	chelem               bool                     // the taker announced a slam
	left                 int                      // tricks left, this one included
	mood                 *[tarot.DeckSize]float32 // see moods; nil for none
	friend               [5]float32               // by seat: probability of being on my side
	share                [5]float32               // by seat: share of the unseen cards they hold

	drive      tarot.Card // the trump to lead when taking everybody's trumps is a good plan
	shy        bool       // a defender who should not open with a trump
	later      [4]int     // seats that play after me in this trick
	laterCount int
	suitOut    [5]int // unseen cards by suit
}

// prepare works out the fields that depend on the others.
func (v *view) prepare() {
	v.table = readTable(v.trick)
	v.laterCount, v.shown = 0, tarot.CardSet{}
	if v.seat != v.taker {
		v.shown = v.mem.shown
	}
	next := v.seat
	for range v.players - 1 - len(v.trick) {
		if next++; next == v.players {
			next = 0
		}
		v.later[v.laterCount] = next
		v.laterCount++
	}
	for s := tarot.Spades; s <= tarot.Trumps; s++ {
		v.suitOut[s] = v.unseen.OfSuit(s).Len()
	}
	total := float32(max(v.unseen.Len(), 1))
	for s := range v.players {
		v.share[s] = float32(v.left) / total
	}
	for _, p := range v.trick {
		v.share[p.Seat] = float32(v.left-1) / total
	}
	v.guessSides()
	v.drive, v.shy = tarot.NoCard, false
	switch {
	case len(v.trick) > 0:
	case v.role == roleTaker && v.suitOut[tarot.Trumps] > 0:
		v.drive = v.drawTrumps()
	case v.role == roleDefender:
		v.shy = 2*v.hand.OfSuit(tarot.Trumps).Len() < v.hand.Len()
	}
}

// guessSides fills friend. With five players the partner is secret at first:
// the gifts made so far tell who it might be.
func (v *view) guessSides() {
	known := v.mem.called || v.role == rolePartner
	for s := range v.players {
		switch {
		case s == v.seat:
			v.friend[s] = 1
		case s == v.taker:
			v.friend[s] = 0
			if v.role == rolePartner {
				v.friend[s] = 1
			}
		case known && v.role != roleTaker:
			v.friend[s] = 0
			if v.role == roleDefender {
				v.friend[s] = 1
			}
		case known:
			v.friend[s] = 0
		}
	}
	if !known {
		v.guessPartner()
	}
}

// guessPartner spreads the suspicion among the players who may hold the called
// card. Called while the partner is secret, by the taker or a defender.
func (v *view) guessPartner() {
	var weight [5]float32
	sum := float32(0.12 * 3) // chance that the card sleeps in the dog
	suit := v.called.Suit()
	for s := range v.players {
		if s == v.seat || s == v.taker || v.mem.isVoid(s, suit) || !v.unseen.Has(v.called) {
			continue
		}
		weight[s] = suspicion(v.mem.gifts[s])
		sum += weight[s]
	}
	for s := range v.players {
		if s == v.seat || s == v.taker {
			continue
		}
		v.friend[s] = weight[s] / sum
		if v.role == roleDefender {
			v.friend[s] = 1 - v.friend[s]
		}
	}
}

// suspicion turns the balance of gifts into a weight: 1 when nothing is known,
// more for a player who feeds the taker, less for one who feeds the others.
func suspicion(gifts int8) float32 {
	switch {
	case gifts >= 4:
		return 3
	case gifts > 0:
		return 1.7
	case gifts <= -4:
		return 0.3
	case gifts < 0:
		return 0.6
	}
	return 1
}

// setPartner tells the view who the partner is once it is public (-1: nobody).
func (v *view) setPartner(partner int) {
	if !v.mem.called || partner < 0 || partner == v.seat {
		return
	}
	v.friend[partner] = 1 - v.friend[partner]
}

// noneOf[u][q] is the chance that a player holding q/64 of the unseen cards has
// none of u given cards. Working it out in advance saves a lot of time.
var noneOf = func() (t [22][65]float32) {
	for q := range t[0] {
		t[0][q] = 1
		for u := 1; u < len(t); u++ {
			t[u][q] = t[u-1][q] * (1 - float32(q)/64)
		}
	}
	return t
}()

// hasNone is the chance that a seat holds none of count unseen cards.
func (v *view) hasNone(seat, count int) float32 {
	return noneOf[min(count, 21)][min(int(v.share[seat]*64+0.5), 64)]
}

// above counts the unseen cards that beat c within its own suit.
func (v *view) above(c tarot.Card) int {
	if c.IsTrump() {
		return v.unseen.Intersect(tarot.TrumpsAbove(c.Rank())).Len()
	}
	n := 0
	for r := c + 1; r%14 != 0; r++ {
		if v.unseen.Has(r) {
			n++
		}
	}
	return n
}

// canBeat is the chance that a seat can take the trick from the card best, when
// the suit led is led and above unseen cards beat best in its suit.
func (v *view) canBeat(seat int, best tarot.Card, led tarot.Suit, above int) float32 {
	if seat == v.taker && v.takerBeats(best, led) {
		return 1
	}
	noTrump := v.mem.isVoid(seat, tarot.Trumps) || best.IsTrump() && int(v.mem.maxTrump[seat]) <= best.Rank()
	if led == tarot.Trumps {
		if noTrump {
			return 0
		}
		return 1 - v.hasNone(seat, above)
	}
	void := float32(1)
	if !v.mem.isVoid(seat, led) {
		void = v.hasNone(seat, v.suitOut[led])
	}
	ruff := float32(0)
	if !noTrump {
		trumps := v.suitOut[tarot.Trumps]
		if best.IsTrump() {
			trumps = above
		}
		ruff = void * (1 - v.hasNone(seat, trumps))
	}
	if best.IsTrump() || void == 1 {
		return ruff
	}
	return ruff + (1-void)*(1-v.hasNone(seat, above))
}

// takerBeats is true when the taker is known to hold a card that takes the trick.
func (v *view) takerBeats(best tarot.Card, led tarot.Suit) bool {
	top := v.shown.OfSuit(led).Highest()
	return top != tarot.NoCard && beats(top, best)
}

// chances estimates, if I play c, how likely my side (ours) and myself (mine)
// are to win the trick.
func (v *view) chances(c tarot.Card) (ours, mine float32) {
	best, led, holder := v.table.best, v.table.led, v.table.winner
	if c != tarot.Excuse {
		if led == tarot.ExcuseSuit {
			led = c.Suit()
		}
		if beats(c, best) {
			best, holder = c, v.seat
		}
	}
	if best == tarot.NoCard {
		return 0.5, 0 // the Excuse is led: anything can happen
	}
	ours, mine = v.friend[holder], 0
	if holder == v.seat {
		mine = 1
	}
	above := v.above(best)
	for _, s := range v.later[:v.laterCount] {
		take := v.canBeat(s, best, led, above)
		ours = ours*(1-take) + take*v.friend[s]
		mine *= 1 - take
	}
	return ours, mine
}
