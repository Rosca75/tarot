package coach

import (
	"flag"
	"fmt"
	"slices"
	"testing"

	"tarot/internal/ai"
	"tarot/internal/tarot"
)

// eachTurn plays random deals, with a mix of weak and good players, and calls visit
// before each decision with the real deal, which the coach never sees.
func eachTurn(t *testing.T, deals int, first uint64, visit func(d *tarot.Deal, o tarot.Observation, seed uint64)) {
	t.Helper()
	for seed := first; seed < first+uint64(deals); seed++ {
		players := 3 + int(seed%3)
		d := tarot.NewDeal(players, int(seed)%players, tarot.NewRand(seed))
		for !d.Over() {
			if d.Phase() == tarot.TrickDone {
				_, err := d.CollectTrick()
				check(t, err)
				continue
			}
			o := d.Observe(d.Turn())
			visit(d, o, seed)
			level := ai.Level(1 + (int(seed)+d.Turn())%3)
			act(t, d, ai.New(level, tarot.NewRand(seed+uint64(len(o.Tricks)))), o)
		}
	}
}

// truth compares the sentences with the hidden cards.
type truth struct {
	d     *tarot.Deal
	o     *tarot.Observation
	trick []tarot.Play
	c     tarot.Card
}

// attack tells the real side of a seat.
func (x truth) attack(seat int) bool { return seat == x.d.Taker() || seat == x.d.Partner() }
func (x truth) friend(seat int) bool { return x.attack(seat) == x.attack(x.o.Seat) }

// winners plays the rest of the trick in every possible way, one player at a time, and
// tells whether an opponent, or a friend, could take it from the card that wins once
// c is played.
func (x truth) result() (winner int, foe, friend bool) {
	trick := append(slices.Clone(x.trick), tarot.Play{Seat: x.o.Seat, Card: x.c})
	winner = tarot.TrickWinner(trick)
	for i := 1; i <= x.o.Players-len(trick); i++ {
		seat := (x.o.Seat + i) % x.o.Players
		for _, c := range tarot.LegalPlays(x.d.Hand(seat), trick, tarot.NoCard).Cards() {
			if tarot.TrickWinner(append(trick, tarot.Play{Seat: seat, Card: c})) == seat {
				foe, friend = foe || !x.friend(seat), friend || x.friend(seat)
			}
		}
	}
	return winner, foe, friend
}

// higher counts the cards of the same suit above c in the other hands.
func (x truth) higher(c tarot.Card) (n int) {
	for s := range x.o.Players {
		if s != x.o.Seat {
			n += above(c, x.d.Hand(s)).Len()
		}
	}
	return n
}

// lie returns what is false in an idea about playing x.c, "" if it is true.
func (x truth) lie(i idea) string {
	winner, foeCan, friendCan := x.result()
	ours := winner >= 0 && x.friend(winner) && !foeCan
	gone := winner >= 0 && !x.friend(winner) && !friendCan
	player, _ := i.Params["player"].(int)
	switch i.Code {
	case "winsSure", "lastWins", "savePetit":
		if winner != x.o.Seat || !ours {
			return "the trick is not won"
		}
	case "higherGone", "masterSuit", "cashEarly", "trumpsGone":
		if x.higher(x.c) > 0 {
			return "somebody has a higher card"
		}
		if i.Code == "trumpsGone" && !ours {
			return "somebody can ruff"
		}
	case "petitHome", "feedSure", "feedMissed", "cheapWinner":
		if !ours {
			return "the trick is not ours"
		}
	case "giveLittle", "cheapestLoss", "excuseSaves", "gavePoints", "petitMissed":
		if !gone {
			return "the trick is not lost"
		}
	case "feedLikely", "letPartner", "returnSuit":
		if !x.friend(player) {
			return "not a partner"
		}
	case "catchPetit":
		if x.friend(player) {
			return "not an opponent"
		}
	case "noOverruff":
		if x.friend(player) || !above(x.c, x.d.Hand(player)).IsEmpty() && tarot.LedSuit(x.trick) != tarot.Trumps &&
			x.d.Hand(player).OfSuit(tarot.LedSuit(x.trick)).IsEmpty() {
			return "that player can overruff"
		}
	}
	return x.lieAboutHands(i)
}

// lieAboutHands does the same for the ideas that say what is left in the hands.
func (x truth) lieAboutHands(i idea) string {
	switch i.Code {
	case "forceTaker", "ruffedLead":
		who, named := i.Params["player"].(int)
		if !named {
			who = x.d.Taker()
		}
		for _, c := range x.d.Hand(who).Cards() {
			if c.Suit().String() == i.Params["suit"] {
				return "that player still has the suit"
			}
		}
	case "drawTrumps":
		out := -x.o.Hand.OfSuit(tarot.Trumps).Len()
		for s := range x.o.Players {
			out += x.d.Hand(s).OfSuit(tarot.Trumps).Len()
		}
		if out > i.Params["n"].(int) {
			return "more trumps are out"
		}
	case "excuseNow", "excuseLate":
		if x.o.Hand.Len() != 2 {
			return "not the last trick but one"
		}
	}
	return ""
}

// plural lists the parameters that must be at least 2, because of the plural in the
// four languages.
func plural(i Reason) bool {
	for _, name := range []string{"n", "points", "percent"} {
		n, ok := i.Params[name].(int)
		if ok && n < 2 && i.Code != "mustGoOver" && i.Code != "cannotGoOver" {
			return false
		}
	}
	return true
}

// TestReasonsAreTrue checks every idea about every legal card in thousands of deals
// against the hidden cards.
func TestReasonsAreTrue(t *testing.T) {
	deals := 1500
	if testing.Short() {
		deals = 300
	}
	said, lies := map[string]int{}, 0
	eachTurn(t, deals, 1, func(d *tarot.Deal, o tarot.Observation, seed uint64) {
		if o.Phase != tarot.Playing || lies > 20 {
			return
		}
		f := newFacts(&o)
		for s := range o.Players {
			x := truth{d: d, o: &o}
			if f.sides[s] == ally && !x.friend(s) || f.sides[s] == foe && x.friend(s) {
				t.Errorf("deal %d: seat %d is wrong about the side of seat %d", seed, o.Seat, s)
				lies++
			}
		}
		better := o.LegalCards.Nth(int(seed) % o.LegalCards.Len())
		for _, c := range o.LegalCards.Cards() {
			x := truth{d, &o, o.Trick.Plays, c}
			for _, i := range append(f.pros(c), f.cons(c, better)...) {
				said[i.Code]++
				problem := badReason(i.Reason, o.Seat, o.Players)
				if problem == "" {
					problem = x.lie(i)
				}
				if problem == "" && !plural(i.Reason) {
					problem = "singular"
				}
				if problem != "" {
					t.Errorf("deal %d, trick %d, seat %d, table %v, card %v: %s %v: %s", seed, len(o.Tricks), o.Seat,
						o.Trick.Plays, c, i.Code, i.Params, problem)
					lies++
				}
			}
		}
	})
	for _, e := range append(slices.Clone(goodMoves), badMoves...) {
		if said[e.code] == 0 && !testing.Short() {
			t.Errorf("%s never happens in %d deals", e.code, deals)
		}
	}
}

// legal tells whether the advice can be followed.
func legal(o *tarot.Observation, h Hint) bool {
	switch h.Kind {
	case kindBid:
		return slices.Contains(o.LegalBids, *h.Bid)
	case kindCall:
		return slices.Contains(o.Callable, *h.Card)
	case kindDiscard:
		pile := tarot.SetOf(h.Cards...)
		return pile.Len() == o.DiscardCount && o.DiscardChoices.Contains(pile) &&
			pile.OfSuit(tarot.Trumps).Len() == o.TrumpsToDiscard
	case kindPlay:
		return o.LegalCards.Has(*h.Card)
	}
	return h.Kind == kindAnnounce
}

// checkReasons verifies a list of reasons ready to be shown.
func checkReasons(o *tarot.Observation, reasons []Reason, atLeast int) error {
	if len(reasons) < atLeast || len(reasons) > 3 {
		return fmt.Errorf("%d reasons", len(reasons))
	}
	codes := map[string]bool{}
	for _, r := range reasons {
		if bad := badReason(r, o.Seat, o.Players); bad != "" {
			return fmt.Errorf("%s", bad)
		}
		if codes[r.Code] || !plural(r) {
			return fmt.Errorf("%s twice, or in the singular", r.Code)
		}
		codes[r.Code] = true
	}
	return nil
}

var adviceDeals = flag.Int("deals", 20, "deals played by TestAdviceInRandomDeals")

// TestAdviceInRandomDeals asks for a hint and a review at every decision of many deals.
func TestAdviceInRandomDeals(t *testing.T) {
	quick(t, 8)
	budget.Workers = 2
	eachTurn(t, *adviceDeals, 10_000, func(d *tarot.Deal, o tarot.Observation, seed uint64) {
		coach := New(tarot.NewRand(seed))
		h := coach.Suggest(o)
		if h.Kind != kindOf(&o) || !legal(&o, h) {
			t.Fatalf("deal %d: illegal advice %+v", seed, h)
		}
		if err := checkReasons(&o, h.Reasons, 1); err != nil {
			t.Errorf("deal %d, %s: %v", seed, h.Kind, err)
		}
		a := anyAction(&o, seed+uint64(len(o.Tricks)))
		f := coach.Review(o, a)
		least := 1
		if f.Verdict == verdictOK {
			least = 0
		}
		if err := checkReasons(&o, f.Reasons, least); err != nil {
			t.Errorf("deal %d, review of %s, %s: %v", seed, h.Kind, f.Verdict, err)
		}
		follow := Action{Kind: h.Kind, Cards: h.Cards, Chelem: h.Chelem}
		if h.Bid != nil {
			follow.Bid = *h.Bid
		}
		if h.Card != nil {
			follow.Card = *h.Card
		}
		if f = coach.Review(o, follow); f.Verdict == verdictMistake {
			t.Errorf("deal %d: following the advice is called a mistake: %+v", seed, f)
		}
	})
}
