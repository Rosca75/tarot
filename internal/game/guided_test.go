package game

import (
	"fmt"
	"os"
	"regexp"
	"slices"
	"strconv"
	"testing"

	"tarot/internal/tarot"
)

// guidedSeed reads the seed of the first guided game from the lesson that starts it.
func guidedSeed(t *testing.T) uint64 {
	t.Helper()
	data, err := os.ReadFile("../../static/js/screens/learn/lessons/first.js")
	if err != nil {
		t.Fatal(err)
	}
	found := regexp.MustCompile(`seed: (\d+)`).FindSubmatch(data)
	if found == nil {
		t.Fatal("no seed in first.js")
	}
	seed, err := strconv.ParseUint(string(found[1]), 10, 64)
	if err != nil {
		t.Fatal(err)
	}
	return seed
}

// followCoach does what the coach advises, or moves the game on.
func followCoach(m *Match) error {
	var err error
	switch m.Awaiting() {
	case AwaitNone:
		_, err = m.Advance()
	case AwaitNextDeal:
		_, err = m.NextDeal()
	case AwaitBid:
		_, _, err = m.Bid(*m.Hint().Bid)
	case AwaitDiscard:
		_, _, err = m.Discard(m.Hint().Cards, false)
	case AwaitPlay:
		_, _, err = m.Play(*m.Hint().Card, tarot.NoPoignee)
	default:
		err = fmt.Errorf("unexpected question %q", m.Awaiting())
	}
	return err
}

// guidedProblem plays the three deals following the coach and says why the
// match would not teach what it should, or "" if it does: the player defends,
// then has a clear Garde and makes it, then a hesitant Petite.
func guidedProblem(t *testing.T, seed uint64) string {
	t.Helper()
	m, _ := NewMatch(Config{Players: 4, Level: 1, Deals: 3, Coach: true, Seed: seed})
	seated := []string{"you", "colette", "marcel", "gaston"} // as pictured by lesson 12
	if !slices.Equal(m.characters, seated) {
		return fmt.Sprintf("seats %v, want %v", m.characters, seated)
	}
	var bids []tarot.Bid
	var oudlers, trumps []int
	for steps := 0; !m.Over() && steps < 600; steps++ {
		if m.Awaiting() == AwaitBid {
			hand := m.deal.Hand(Human)
			bids = append(bids, *m.Hint().Bid)
			trumps = append(trumps, hand.OfSuit(tarot.Trumps).Len())
			oudlers = append(oudlers, countOudlers(t, hand))
		}
		if err := followCoach(m); err != nil {
			return err.Error()
		}
	}
	want := []tarot.Bid{tarot.Pass, tarot.Garde, tarot.Petite}
	if !m.Over() || m.dealt != 3 || !slices.Equal(bids, want) {
		return fmt.Sprintf("over %v after %d dealt, advice %v: want %v", m.Over(), m.dealt, bids, want)
	}
	for i, h := range m.history {
		if (h.Taker == Human) != (i > 0) {
			return fmt.Sprintf("deal %d: taker %d", i+1, h.Taker)
		}
	}
	if oudlers[1] != 2 || trumps[1] < 8 || !m.history[1].Made {
		return fmt.Sprintf("deal 2 is not a clear Garde: %d oudlers, %d trumps, made %v",
			oudlers[1], trumps[1], m.history[1].Made)
	}
	return ""
}

// If this fails after a change to the computer players or the coach, another
// seed has to be found (see TestFindGuidedSeed).
func TestFirstGuidedGame(t *testing.T) {
	if problem := guidedProblem(t, guidedSeed(t)); problem != "" {
		t.Fatal(problem)
	}
}

func countOudlers(t *testing.T, hand tarot.CardSet) int {
	t.Helper()
	n := 0
	for _, name := range []string{"T1", "T21", "EX"} {
		card, err := tarot.ParseCard(name)
		if err != nil {
			t.Fatal(err)
		}
		if hand.Has(card) {
			n++
		}
	}
	return n
}
