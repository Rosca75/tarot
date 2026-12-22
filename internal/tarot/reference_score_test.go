package tarot

import "slices"

// The scoring half of the reference: see reference_test.go.

// refCount returns the cards owned by the attack and the correction due to the
// half-point card given in exchange of the Excuse.
func (g *refGame) refCount() (pile []string, exchange int) {
	if g.bid != 4 { // everything but Garde contre
		if g.bid == 3 {
			pile = append(pile, g.dog...)
		} else {
			pile = append(pile, g.discard...)
		}
	}
	won := map[bool]int{}
	for _, w := range g.winners {
		won[g.attack(w)]++
	}
	for i, trick := range g.tricks {
		winAttack := g.attack(g.winners[i])
		for _, p := range trick {
			owner := winAttack
			if side := g.attack(p.seat); p.card == "EX" {
				last := i == len(g.tricks)-1
				switch {
				case won[side] == 0:
					owner = !side
				case last && won[side] == len(g.tricks):
					owner = side
				case last:
					owner = !side
				default:
					owner = side
				}
				// Whoever takes the Excuse out of a trick won by the
				// others gives a half-point card back.
				if owner != winAttack {
					exchange = 1
					if owner {
						exchange = -1
					}
				}
			}
			if owner {
				pile = append(pile, p.card)
			}
		}
	}
	return pile, exchange
}

// petitAuBout is +1 for the attack, -1 for the defence.
func (g *refGame) petitAuBout(attackSlam bool) int {
	last := len(g.tricks) - 1
	where := []int{last}
	if attackSlam && slices.ContainsFunc(g.tricks[last], func(p refPlay) bool {
		return p.card == "EX" && p.seat == g.winners[last]
	}) {
		where = append(where, last-1)
	}
	for _, i := range where {
		for _, p := range g.tricks[i] {
			if p.card == "T1" {
				if g.attack(g.winners[i]) {
					return 1
				}
				return -1
			}
		}
	}
	return 0
}

func (g *refGame) score() refOutcome {
	var s refOutcome
	pile, exchange := g.refCount()
	s.points = exchange
	for _, c := range pile {
		s.points += refValue(c)
		if refOudler(c) {
			s.oudlers = append(s.oudlers, c)
		}
	}
	s.target = 2 * []int{56, 51, 41, 36}[len(s.oudlers)]
	s.made = s.points >= s.target
	gap := s.points - s.target
	sign := 1
	if !s.made {
		gap, sign = -gap, -1
	}
	s.diff = (gap + 1) / 2
	s.slam = g.slamBonus()
	s.pab = g.petitAuBout(s.slam > 0)
	mult := []int{0, 1, 2, 4, 6}[g.bid]
	s.each = (sign*(25+s.diff)+10*s.pab)*mult + s.slam
	for _, level := range g.poignees {
		s.each += sign * []int{0, 20, 30, 40}[level]
	}
	s.scores = make([]int, g.n)
	for seat := range s.scores {
		switch {
		case seat == g.taker && g.partner >= 0:
			s.scores[seat] = 2 * s.each
		case seat == g.taker:
			s.scores[seat] = (g.n - 1) * s.each
		case seat == g.partner:
			s.scores[seat] = s.each
		default:
			s.scores[seat] = -s.each
		}
	}
	return s
}
