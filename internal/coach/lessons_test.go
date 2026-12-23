package coach

import (
	"fmt"
	"os"
	"regexp"
	"strings"
	"testing"

	"tarot/internal/ai"
	"tarot/internal/tarot"
)

// lessonHand reads a hand and the right answer in the lesson about bidding.
func lessonHand(t *testing.T, id string) (hand string, answer tarot.Bid) {
	t.Helper()
	file, err := os.ReadFile("../../static/js/screens/learn/lessons/bids.js")
	check(t, err)
	found := regexp.MustCompile(`(?s)id: '` + id + `'.*?answer: '(\w+)'.*?hand: \[(.*?)\]`).FindStringSubmatch(string(file))
	if found == nil {
		t.Fatalf("no hand %q in the lesson", id)
	}
	check(t, answer.UnmarshalText([]byte(found[1])))
	return strings.NewReplacer("'", " ", ",", " ").Replace(found[2]), answer
}

// TestLessonAnswers: whoever answers like the lesson is not corrected by the coach, and
// the coach would not bid higher.
func TestLessonAnswers(t *testing.T) {
	quick(t, 800)
	for _, id := range []string{"weak", "medium", "strong"} {
		hand, answer := lessonHand(t, id)
		o := dealt(t, 4, hand, "").Observe(0)
		for seed := range uint64(4) {
			coach := New(tarot.NewRand(seed))
			if h := coach.Suggest(o); *h.Bid != answer {
				t.Errorf("%s, seed %d: the coach advises %v, the lesson %v", id, seed, *h.Bid, answer)
			}
			if f := coach.Review(o, Action{Kind: kindBid, Bid: answer}); f.Verdict == verdictMistake {
				t.Errorf("%s, seed %d: %v is called a mistake: %v", id, seed, answer, f.Reasons)
			}
		}
	}
}

// TestPrudentBids: the bid follows the chances of winning, and the arguments the bid.
func TestPrudentBids(t *testing.T) {
	bidding := func(hand string) *tarot.Observation {
		o := dealt(t, 4, hand, "").Observe(0)
		return &o
	}
	s := study{kind: kindBid}
	// A Garde that wins one time in two becomes a Petite, a poor Petite a pass.
	for _, c := range []struct {
		win  float64
		want tarot.Bid
	}{{0.7, tarot.Garde}, {0.5, tarot.Petite}, {0.4, tarot.Pass}} {
		s.options = []ai.Option{{Bid: tarot.Pass}, {Bid: tarot.Petite, Win: c.win}, {Bid: tarot.Garde, Value: 9, Win: c.win}}
		if got := s.prudent(s.options[2]).Bid; got != c.want {
			t.Errorf("a Garde won %v of the time: %v, want %v", c.win, got, c.want)
		}
	}
	o := bidding(strong)
	said(t, o, all(s.bidIdeas(ai.Option{Bid: tarot.Petite, Win: 0.5})), "evenChance")
	// The arguments never contradict the advice.
	mixed := study{o: bidding("T21 T1 EX T3 S2 S3 S4 S5 H5 H6 H7 H8 C1 C2 C3 C4 C5 C6"), kind: kindBid}
	for _, i := range mixed.bidReasons(ai.Option{Bid: tarot.Garde, Win: 0.9}) {
		if forPassing[i.Code] {
			t.Errorf("%s speaks against a Garde", i.Code)
		}
	}
	mixed.o = bidding("T2 T3 T4 T5 T6 T7 T8 S2 S3 H5 H6 H7 H8 C1 C2 C3 C4 C5")
	for _, i := range mixed.bidReasons(ai.Option{Bid: tarot.Pass}) {
		if forTaking[i.Code] {
			t.Errorf("%s speaks against passing", i.Code)
		}
	}
}

// TestModestGarde: winning with a Garde what could have been a Garde sans is praised.
func TestModestGarde(t *testing.T) {
	quick(t, 200)
	o := dealt(t, 4, sure, "").Observe(0)
	f := New(tarot.NewRand(1)).Review(o, Action{Kind: kindBid, Bid: tarot.Garde})
	if f.Verdict != verdictGreat {
		t.Errorf("a Garde with a giant hand: %s", f.Verdict)
	}
	said(t, &o, f.Reasons, "couldDare")
}

// replay plays a deal between players of level 4 until seat plays its card in a trick.
func replay(t *testing.T, seed uint64, players int, level ai.Level, stop func(o *tarot.Observation) bool) *tarot.Observation {
	t.Helper()
	d := tarot.NewDeal(players, int(seed)%players, tarot.NewRand(seed))
	var seats []ai.Player
	for s := range players {
		seats = append(seats, ai.New(level, tarot.NewRand(seed*10+uint64(s))))
	}
	for !d.Over() {
		if d.Phase() == tarot.TrickDone {
			_, err := d.CollectTrick()
			check(t, err)
			continue
		}
		o := d.Observe(d.Turn())
		if o.Phase == tarot.Playing && stop(&o) {
			return &o
		}
		act(t, d, seats[d.Turn()], o)
	}
	return nil
}

// TestPetitIsNotRisked: the coach never advises a Petit that can be taken, and says
// that opening a trick with it is a mistake.
func TestPetitIsNotRisked(t *testing.T) {
	quick(t, 60)
	leads, others := 0, 0
	for seed := uint64(0); leads < 20 || others < 20; seed++ {
		o := replay(t, seed, 3+int(seed%3), ai.Espresso, func(o *tarot.Observation) bool {
			return len(o.Tricks) >= int(seed%9) && o.LegalCards.Has(tarot.Petit) && newFacts(o).reckless(tarot.Petit)
		})
		if o == nil {
			continue
		}
		where := fmt.Sprintf("seed %d, trick %d", seed, len(o.Tricks)+1)
		coach := New(tarot.NewRand(seed))
		if h := coach.Suggest(*o); *h.Card == tarot.Petit {
			t.Errorf("%s: advises the Petit: %v", where, h.Reasons)
		}
		if len(o.Trick.Plays) > 0 {
			others++
			continue
		}
		leads++
		if f := coach.Review(*o, Action{Kind: kindPlay, Card: tarot.Petit}); 3*newFacts(o).left > (tarot.Rules{Players: o.Players}).HandSize() &&
			(f.Verdict != verdictMistake || f.Reasons[0].Code != "petitRisked") {
			t.Errorf("%s: leading the Petit is %s %v", where, f.Verdict, f.Reasons)
		}
	}
}
