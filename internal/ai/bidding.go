package ai

import (
	"math"

	"tarot/internal/tarot"
)

// Average distance between the margin predicted for a hand and the real one, in
// half-points, for 3, 4 and 5 players. Measured when the weights are learnt.
var spreads = [3]float64{17.8, 21, 25.8}

// dogWorth is what changes sides when the dog goes to the defence (Garde
// contre), in half-points.
const dogWorth = 18

// ladder is the margin a sensible player wants before each bid, in half-points,
// indexed by tarot.Bid. The first one is not used.
type ladder [5]float64

// usual gives the ladders of an experienced player with 3, 4 and 5 players. They
// are a little bolder than what would earn the most: like people, they came to
// play, and win about two contracts out of three.
var usual = [3]ladder{{0, -14, -8, 10, 20}, {0, -12, -4, 14, 20}, {0, -16, -9, 20, 36}}

// quiet counts the players who have spoken, if all of them passed.
func quiet(o *tarot.Observation) int {
	for _, e := range o.Bids {
		if e.Bid != tarot.Pass {
			return 0
		}
	}
	return len(o.Bids)
}

// bidMargin predicts the margin of a hand for one bid.
func bidMargin(hand tarot.CardSet, players int, b tarot.Bid) float64 {
	switch b {
	case tarot.GardeSans:
		return learnt.Sans[players-3].valueOf(hand, players)
	case tarot.GardeContre:
		return learnt.Sans[players-3].valueOf(hand, players) - dogWorth
	}
	return learnt.Hand[players-3].valueOf(hand, players)
}

// bidFrom returns the highest bid whose margin is sufficient, or Pass. extra is
// added to the margins: it stands for optimism, or for a mistake.
func (l *ladder) bidFrom(hand tarot.CardSet, players int, above tarot.Bid, extra float64) tarot.Bid {
	for b := tarot.GardeContre; b > above; b-- {
		if bidMargin(hand, players, b)+extra >= l[b] {
			return b
		}
	}
	return tarot.Pass
}

// gameLove is how many half-points of margin a player gives up on a Petite each
// time somebody passes before them. It costs them a little, but fewer deals are
// thrown away: at a table of four with a timid human, that was one in three.
const gameLove = 2.5

// choose is the bid of a player who has heard the others. extra is an error of
// judgement, as in bidFrom.
func (l *ladder) choose(o *tarot.Observation, extra float64) tarot.Bid {
	above := tarot.Pass
	for _, b := range o.Bids {
		above = max(above, b.Bid)
	}
	bid := l.bidFrom(o.Hand, o.Players, above, extra)
	nerve := gameLove * float64(quiet(o))
	if bid == tarot.Pass && nerve > 0 && bidMargin(o.Hand, o.Players, tarot.Petite)+extra+nerve >= l[tarot.Petite] {
		return tarot.Petite
	}
	return bid
}

// bidChance is the chance that a player with this hand makes this bid when the
// best one so far is above.
func bidChance(hand tarot.CardSet, players int, above, made tarot.Bid) float64 {
	// reach is the chance that the hand is found good enough for a bid.
	reach := func(b tarot.Bid) float64 {
		if b > tarot.GardeContre {
			return 0
		}
		return 1 / (1 + math.Exp((usual[players-3][b]-bidMargin(hand, players, b))/stubborn*2))
	}
	if made == tarot.Pass {
		return 1 - reach(above+1)
	}
	return reach(made) * (1 - reach(made+1))
}
