package ai

import (
	"testing"

	"tarot/internal/tarot"
)

// blunder names a mistake that nobody makes after a few evenings of play, or
// returns "". It only judges clear cases: the sides are public, and nobody of my
// side can still win the trick.
func blunder(o *tarot.Observation, c tarot.Card) string {
	m := recall(o)
	v := seen(o, &m)
	v.prepare()
	v.setPartner(o.Partner)
	others := o.LegalCards
	others.Remove(c)
	if c == tarot.Excuse || others.IsEmpty() {
		return ""
	}
	if v.left == 2 && others.Has(tarot.Excuse) && !v.sweeping() {
		return "keeps the Excuse for the last trick, where it is lost"
	}
	if v.table.led == tarot.ExcuseSuit {
		if c == tarot.Petit && v.left > 3 && others != tarot.SetOf(tarot.Excuse) && v.above(c) > 0 {
			return "leads the Petit into bigger trumps"
		}
		return ""
	}
	if !m.called && v.role != rolePartner { // the partner knows the sides before the others
		return ""
	}
	if ours, _ := v.chances(c); ours > 0.01 {
		return ""
	}
	if c == tarot.Petit && v.left <= 3 {
		return "" // giving it now may avoid losing it in the last trick
	}
	for rest := others; !rest.IsEmpty(); {
		if cheaper := rest.Pop(); cheaper != tarot.Excuse && cheaper.Value() <= 1 && c.Value() >= 3 {
			return "gives " + c.String() + " to the other side for nothing"
		}
	}
	return ""
}

// blunders counts the mistakes of a level, by kind, in some deals.
func blunders(t *testing.T, level Level, n, deals int) (moves int, found map[string]int) {
	t.Helper()
	found = map[string]int{}
	for seed := range uint64(deals) {
		d := tarot.NewDeal(n, int(seed)%n, tarot.NewRand(seed))
		var players []Player
		for s := range n {
			players = append(players, NewWithBudget(level, tarot.NewRand(seed*8+uint64(s)), smallBudget))
		}
		for !d.Over() {
			if d.Phase() != tarot.Playing {
				act(t, d, players)
				continue
			}
			o := d.Observe(d.Turn())
			act(t, d, players)
			plays := d.CurrentTrick().Plays
			moves++
			if what := blunder(&o, plays[len(plays)-1].Card); what != "" {
				found[what]++
			}
		}
	}
	return moves, found
}

// TestNoBlunders watches many deals. Level 1 is allowed to blunder. Level 2 does
// it when it forgets that a big trump or a king is still out, less than once in
// 100 cards. The others never do.
func TestNoBlunders(t *testing.T) {
	deals := map[Level]int{CafeCreme: 200, Espresso: 200, Ristretto: 4}
	for level, count := range deals {
		for n := 3; n <= 5; n++ {
			moves, found := blunders(t, level, n, count)
			total := 0
			for _, k := range found {
				total += k
			}
			if level == CafeCreme && total*100 > moves || level > CafeCreme && total > 0 {
				t.Errorf("level %d, %d players: %v in %d moves", level, n, found, moves)
			}
		}
	}
}
