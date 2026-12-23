package ai

import (
	_ "embed" // needed for go:embed below
	"encoding/json"
	"fmt"

	"tarot/internal/tarot"
)

// Kinds of moves. Each has its own weights. A trick is "settled" when no opponent
// plays after me: I then know who takes it.
const (
	moveLead          = iota // opens the trick
	moveFollow               // has the suit led
	moveFollowOurs           // the same, in a trick that a partner is sure to win
	moveFollowTheirs         // the same, in a settled trick that an opponent holds
	moveTrump                // must play a trump: ruffs, or trumps were led
	moveTrumpSettled         // the same, in a settled trick
	moveDiscard              // has neither: plays anything
	moveDiscardOurs          // the same, in a trick that a partner is sure to win
	moveDiscardTheirs        // the same, in a settled trick that an opponent holds
	moveCount
)

// stageCount: the weights also change between the start, the middle and the end
// of the deal.
const stageCount = 3

// playWeights holds one weight per feature for each role, stage and kind of move.
type playWeights [roleCount][stageCount][moveCount]features

// tables is the content of weights.json: everything that was learnt by playing
// millions of simulated deals (see docs/04-AI-LEVELS.md). Lists are indexed by
// the number of players minus 3.
type tables struct {
	Play [3]playWeights `json:"play"`
	Hand [3]handWeights `json:"hand"` // value of a hand before the dog
	Keep [3]handWeights `json:"keep"` // value of a hand after the discard
	Sans [3]handWeights `json:"sans"` // value of a hand played without the dog
	Call callWeights    `json:"call"` // choice of the card called with five players
}

//go:embed weights.json
var weightsFile []byte

// learnt is read once when the program starts.
var learnt = loadTables()

// loadTables decodes weights.json. The file is part of the program, so a mistake
// in it is a programming error: better to stop at once than to play badly.
func loadTables() *tables {
	t := new(tables)
	if err := json.Unmarshal(weightsFile, t); err != nil {
		panic(fmt.Sprintf("ai: weights.json: %v", err))
	}
	return t
}

// kind tells which sort of move the player has to make.
func (v *view) kind() int {
	led := v.table.led
	if led == tarot.ExcuseSuit {
		return moveLead
	}
	foes := float32(0) // opponents who play after me
	for _, s := range v.later[:v.laterCount] {
		foes += 1 - v.friend[s]
	}
	status := 0 // open
	if foes < 0.1 {
		status = 1 // ours
		if v.friend[v.table.winner] < 0.5 {
			status = 2 // theirs
		}
	}
	switch {
	case led != tarot.Trumps && !v.hand.OfSuit(led).IsEmpty():
		return moveFollow + status
	case !v.hand.OfSuit(tarot.Trumps).IsEmpty():
		return moveTrump + min(status, 1)
	}
	return moveDiscard + status
}

// stage is 0 during the first third of the deal, then 1, then 2.
func (v *view) stage() int {
	total := tarot.Rules{Players: v.players}.HandSize()
	return min((total-v.left)*stageCount/total, stageCount-1)
}

// weights returns the line of weights that applies to this decision.
func (v *view) weights() *features {
	return &v.book[v.role][v.stage()][v.kind()]
}

// score adds up the arguments about a card. Only the differences between the
// cards of one decision mean something.
func (v *view) score(c tarot.Card, w *features) float32 {
	var f features
	v.describe(c, &f)
	return dot(&f, w) + v.principle(c, &f)
}

// principle settles a few questions that players answer by principle, whatever
// the usual arguments say:
//   - a taker who has decided to take the trumps leads one;
//   - a defender does not lead trumps, which would help the taker, unless half of
//     their hand is trumps. Left alone, the learning made all the defenders lead
//     trumps in chorus: it worked between them, but no human partner would
//     understand it;
//   - nobody risks the Petit when it has more than one chance in five of being
//     lost, until the last tricks, when keeping it is a risk as well;
//   - an opponent's Petit on the table is worth the trump that is sure to catch
//     it. Players hardly ever put it there, so the learning never saw it, and the
//     simulations of level 4 believed that leading the Petit was safe.
func (v *view) principle(c tarot.Card, f *features) float32 {
	switch {
	case v.table.petit >= 0 && v.friend[v.table.petit] < 0.5:
		return 4 * f[fTrickWon] * 20 / float32(v.table.points) // 4 × chance that my side wins
	case c == v.drive:
		return 3
	case v.shy && c.IsTrump(), c == tarot.Petit && v.left > 3 && f[fPetitLost] > 0.2:
		return -3
	}
	return 0
}

// dot is the sum of the products of two lists. Four partial sums at a time: this
// is the innermost loop of the simulations, and processors like it better so.
func dot(f, w *features) float32 {
	var a, b, c, d float32
	i := 0
	for ; i+3 < len(f); i += 4 {
		a += f[i] * w[i]
		b += f[i+1] * w[i+1]
		c += f[i+2] * w[i+2]
		d += f[i+3] * w[i+3]
	}
	for ; i < len(f); i++ {
		a += f[i] * w[i]
	}
	return a + b + c + d
}

// pick returns the card the policy likes best. The view must be prepared.
func (v *view) pick() tarot.Card {
	w := v.weights()
	best, top := tarot.NoCard, float32(0)
	v.legal = v.timeExcuse()
	if top := v.legal.OfSuit(tarot.Trumps).Highest(); v.chelem && v.role == roleTaker && v.kind() == moveLead &&
		top != tarot.NoCard && v.suitOut[tarot.Trumps] > 0 && v.above(top) == 0 {
		return top // a slam was announced: take all their trumps first
	}
	for rest := v.distinct(); !rest.IsEmpty(); {
		c := rest.Pop()
		s := v.score(c, w)
		if v.mood != nil {
			s += v.mood[c]
		}
		if best == tarot.NoCard || s > top {
			best, top = c, s
		}
	}
	return best
}

// timeExcuse settles the two cases where the Excuse is a matter of rules and
// not of judgement. It is lost in the last trick, so it must go before; but if my
// side wins every trick, it must be the very last card, to complete the slam.
func (v *view) timeExcuse() tarot.CardSet {
	if !v.legal.Has(tarot.Excuse) || v.legal.Len() == 1 {
		return v.legal
	}
	early := v.left > tarot.Rules{Players: v.players}.HandSize()*2/3
	if sweep := v.sweeping(); sweep && v.role != roleDefender && (v.chelem || !early) {
		return v.legal.Minus(tarot.SetOf(tarot.Excuse))
	} else if v.left == 2 && !sweep {
		return tarot.SetOf(tarot.Excuse)
	}
	return v.legal
}

// sweeping is true while my side has won every trick.
func (v *view) sweeping() bool {
	for s := range v.players {
		if v.mem.winners>>s&1 == 1 && v.friend[s] < 0.5 {
			return false
		}
	}
	return true
}

// distinct removes from the legal cards those that are worth exactly the same as
// their neighbour: with the 3, 4 and 5 of a suit, or when the cards in between
// are gone, only the lowest is kept.
func (v *view) distinct() tarot.CardSet {
	kept, previous := tarot.CardSet{}, tarot.NoCard
	for rest := v.legal; !rest.IsEmpty(); {
		c := rest.Pop()
		if previous == tarot.NoCard || !v.same(previous, c) {
			kept.Add(c)
		}
		previous = c
	}
	return kept
}

// same tells whether two neighbours of my hand, a below b, are interchangeable.
func (v *view) same(a, b tarot.Card) bool {
	if a.Suit() != b.Suit() || a.Value() != b.Value() {
		return false
	}
	for c := a + 1; c < b; c++ {
		if v.unseen.Has(c) || v.table.best == c {
			return false
		}
	}
	return true
}
