package game

import (
	"os"
	"slices"
	"strconv"
	"testing"

	"tarot/internal/tarot"
)

// auction plays only the bidding of deal n of a guided match: a cheap filter for
// the search. It returns the coach's advice to the human, the contract and the taker.
func auction(seed uint64, n, version int) (advice, contract tarot.Bid, taker int) {
	m, _ := NewMatch(Config{Players: 4, Level: 1, Deals: 3, Coach: true, Seed: seed})
	m.deal = tarot.NewDeal(4, (m.firstDeal+n)%4, m.rng(streamDeal, n))
	m.dealt, m.version = n+1, version
	for !m.deal.Cancelled() && m.deal.Phase() == tarot.Bidding && !m.deal.AllPassed() {
		if m.deal.Turn() == Human {
			advice = *m.Hint().Bid
		}
		if err := followCoach(m); err != nil {
			return advice, tarot.Pass, -1
		}
	}
	if m.deal.Cancelled() || m.deal.AllPassed() {
		return advice, tarot.Pass, -1
	}
	return advice, m.deal.Contract(), m.deal.Taker()
}

// promising filters seeds on the seats, the second hand and the three auctions.
func promising(t *testing.T, seed uint64) bool {
	m, _ := NewMatch(Config{Players: 4, Level: 1, Deals: 3, Coach: true, Seed: seed})
	if !slices.Equal(m.characters, []string{"you", "colette", "marcel", "gaston"}) {
		return false
	}
	second := tarot.NewDeal(4, (m.firstDeal+1)%4, m.rng(streamDeal, 1)).Hand(Human)
	if countOudlers(t, second) != 2 || second.OfSuit(tarot.Trumps).Len() < 8 {
		return false
	}
	// The versions of deals 2 and 3 are only guesses; the full test decides.
	if a, _, k := auction(seed, 1, 100); a != tarot.Garde || k != Human {
		return false
	}
	if a, _, k := auction(seed, 2, 200); a != tarot.Petite || k < 0 {
		return false
	}
	a, c, k := auction(seed, 0, 1)
	return a == tarot.Pass && k > Human && c <= tarot.Garde
}

// Looks for a new seed for the first guided game (a few minutes):
//
//	TAROT_FIND_GUIDED=1 go test ./internal/game -run FindGuidedSeed -v -timeout 30m
//
// Put the seed it logs in static/js/screens/learn/lessons/first.js.
func TestFindGuidedSeed(t *testing.T) {
	from, err := strconv.ParseUint(os.Getenv("TAROT_FIND_GUIDED"), 10, 64)
	if err != nil {
		t.Skip("set TAROT_FIND_GUIDED to a first seed to search")
	}
	for seed := from; ; seed++ {
		if !promising(t, seed) {
			continue
		}
		if guidedProblem(t, seed) == "" {
			t.Logf("seed: %d", seed)
			return
		}
	}
}
