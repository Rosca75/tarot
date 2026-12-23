package tarot

import (
	"slices"
	"strconv"
)

// This file is a second, deliberately naive implementation of docs/03-RULES.md.
// It was written from the document alone, before reading the engine, and shares
// nothing with it: here a card is its short name ("S1", "T21", "EX") and a hand
// is a plain list. reference_fuzz_test.go plays random deals on both.

// refSuit gives the letter of the suit ("T" for trumps, "E" for the Excuse).
func refSuit(c string) string { return c[:1] }

// refRank gives the number printed on the card, 0 for the Excuse.
func refRank(c string) int {
	if c == "EX" {
		return 0
	}
	n, err := strconv.Atoi(c[1:])
	if err != nil {
		panic(err)
	}
	return n
}

func refOudler(c string) bool { return c == "T1" || c == "T21" || c == "EX" }

// refValue is the worth of a card in half-points.
func refValue(c string) int {
	switch {
	case refOudler(c):
		return 9
	case refSuit(c) == "T" || refRank(c) <= 10:
		return 1
	}
	return map[int]int{11: 3, 12: 5, 13: 7, 14: 9}[refRank(c)]
}

func refFilter(list []string, keep func(string) bool) []string {
	var out []string
	for _, c := range list {
		if keep(c) {
			out = append(out, c)
		}
	}
	return out
}

func refOfSuit(list []string, suit string) []string {
	return refFilter(list, func(c string) bool { return refSuit(c) == suit })
}

// refDeck lists the 78 cards.
func refDeck() []string {
	var deck []string
	for _, suit := range []string{"S", "H", "D", "C"} {
		for r := 1; r <= 14; r++ {
			deck = append(deck, suit+strconv.Itoa(r))
		}
	}
	for r := 1; r <= 21; r++ {
		deck = append(deck, "T"+strconv.Itoa(r))
	}
	return append(deck, "EX")
}

type refPlay struct {
	seat int
	card string
}

// refLegal lists the cards that may be played. ban is the called card during
// the first trick with five players, "" otherwise.
func refLegal(hand []string, trick []refPlay, ban string) []string {
	if len(trick) == 0 {
		if ban == "" {
			return hand
		}
		ok := refFilter(hand, func(c string) bool { return c == ban || refSuit(c) != refSuit(ban) })
		if len(ok) == 0 {
			return hand
		}
		return ok
	}
	led, best := "", 0
	for _, p := range trick {
		if p.card != "EX" && led == "" {
			led = refSuit(p.card)
		}
		if refSuit(p.card) == "T" {
			best = max(best, refRank(p.card))
		}
	}
	if led == "" {
		return hand // only the Excuse so far
	}
	excuse := refFilter(hand, func(c string) bool { return c == "EX" })
	if own := refOfSuit(hand, led); led != "T" && len(own) > 0 {
		return append(own, excuse...)
	}
	trumps := refOfSuit(hand, "T")
	if len(trumps) == 0 {
		return hand
	}
	if over := refFilter(trumps, func(c string) bool { return refRank(c) > best }); len(over) > 0 {
		trumps = over
	}
	return append(slices.Clone(trumps), excuse...)
}

// refWinner gives the seat winning the trick, leaving aside the Excuse of a slam.
func refWinner(trick []refPlay) int {
	winner, card := -1, ""
	for _, p := range trick {
		switch {
		case p.card == "EX":
		case card == "",
			refSuit(p.card) == refSuit(card) && refRank(p.card) > refRank(card),
			refSuit(p.card) == "T" && refSuit(card) != "T":
			winner, card = p.seat, p.card
		}
	}
	return winner
}

// refGame is the state followed by the reference, and the input of the score.
type refGame struct {
	n, dealer    int
	dealt, hands [][]string
	dog, discard []string
	bids         []int // in speaking order
	taker, bid   int
	called       string
	partner      int
	slam         bool // announced
	poignees     []int
	shownBy      []int
	tricks       [][]refPlay
	winners      []int
}

func (g *refGame) attack(seat int) bool {
	return seat == g.taker || g.partner >= 0 && seat == g.partner
}

func (g *refGame) handSize() int { return map[int]int{3: 24, 4: 18, 5: 15}[g.n] }

// trickWinner applies the exception of the Excuse in the last trick: it
// wins if its side took every previous trick.
func (g *refGame) trickWinner(trick []refPlay) int {
	if len(g.tricks) == g.handSize()-1 {
		for _, p := range trick {
			if p.card != "EX" {
				continue
			}
			all := true
			for _, w := range g.winners {
				all = all && g.attack(w) == g.attack(p.seat)
			}
			if all {
				return p.seat
			}
		}
	}
	return refWinner(trick)
}

// slamBonus is positive only when the attack wins every trick.
func (g *refGame) slamBonus() int {
	won := 0
	for _, w := range g.winners {
		if g.attack(w) {
			won++
		}
	}
	switch {
	case won == len(g.tricks) && g.slam:
		return 400
	case won == len(g.tricks):
		return 200
	case won == 0 || g.slam:
		return -200
	}
	return 0
}

type refOutcome struct {
	points, target, diff, pab, slam, each int
	made                                  bool
	oudlers                               []string
	scores                                []int
}
