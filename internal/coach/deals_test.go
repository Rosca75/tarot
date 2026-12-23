package coach

import (
	"testing"
	"time"

	"tarot/internal/ai"
	"tarot/internal/tarot"
)

// covered collects the codes that a made-up situation has produced. TestEveryCode...,
// in strings_test.go so that it runs last, checks that none was forgotten.
var covered = map[string]bool{}

// said checks the ideas of a situation: all well formed, and the given codes present.
func said(t *testing.T, o *tarot.Observation, reasons []Reason, codes ...string) {
	t.Helper()
	found := map[string]bool{}
	for _, r := range reasons {
		if bad := badReason(r, o.Seat, o.Players); bad != "" {
			t.Error(bad)
		}
		found[r.Code] = true
	}
	for _, code := range codes {
		if !found[code] {
			t.Errorf("%s was not said: %v", code, reasons)
		}
		covered[code] = covered[code] || found[code]
	}
}

// all returns the reasons of a list of ideas.
func all(ideas []idea) (list []Reason) {
	for _, i := range ideas {
		list = append(list, i.Reason)
	}
	return list
}

// dealt deals a given hand to seat 0, who speaks first, and the rest at random.
func dealt(t *testing.T, players int, hand, dog string) *tarot.Deal {
	t.Helper()
	size, rng := tarot.Rules{Players: players}.HandSize(), tarot.NewRand(7)
	free := tarot.AllCards().Minus(set(hand)).Minus(set(dog))
	hands := make([][]tarot.Card, players)
	hands[0] = set(hand).Cards()
	draw := func() tarot.Card {
		c := free.Nth(rng.IntN(free.Len()))
		free.Remove(c)
		return c
	}
	for i := range hands {
		for len(hands[i]) < size {
			hands[i] = append(hands[i], draw())
		}
	}
	under := set(dog).Cards()
	for !free.IsEmpty() {
		under = append(under, draw())
	}
	d, err := tarot.NewDealFrom(players, players-1, hands, under)
	check(t, err)
	return d
}

// taken makes seat 0 win the bidding.
func taken(t *testing.T, d *tarot.Deal, bid tarot.Bid, called string) *tarot.Deal {
	t.Helper()
	check(t, d.Bid(0, bid))
	for d.Phase() == tarot.Bidding {
		check(t, d.Bid(d.Turn(), tarot.Pass))
	}
	if called != "" {
		check(t, d.Call(0, one(called)))
	}
	return d
}

const (
	weak   = "T3 T7 S2 S4 S5 S7 H1 H3 H4 H6 H8 D2 D5 D7 D8 C3 C4 C9"
	strong = "T21 T20 T19 T18 T16 T12 T9 T5 T1 EX S14 S13 S2 H14 H3 D14 D4 D5"
	sure   = "T21 T20 T19 T18 T17 T16 T15 T14 T13 T12 T11 EX S14 S13 S12 H14 H13 D14"
)

// quick makes the simulations small, and independent of the clock, for one test.
func quick(t *testing.T, worlds int) {
	usual := budget
	budget = ai.Budget{Worlds: worlds, Setup: worlds}
	t.Cleanup(func() { budget = usual })
}

func TestBidAdvice(t *testing.T) {
	quick(t, 100)
	bidding := func(hand string) *tarot.Observation {
		o := dealt(t, 4, hand, "").Observe(0)
		return &o
	}
	coach := New(tarot.NewRand(1))
	o := bidding(weak)
	h := coach.Suggest(*o)
	if h.Kind != kindBid || *h.Bid != tarot.Pass {
		t.Errorf("weak hand: %v", h)
	}
	said(t, o, h.Reasons, "noOudler", "fewTrumps")
	said(t, o, []Reason{chanceIdea("chance", ai.Option{Bid: tarot.Garde, Win: 0.02}).Reason}, "chanceNone")
	said(t, o, []Reason{chanceIdea("overbid", ai.Option{Bid: tarot.Garde, Win: 0.3}).Reason}, "overbid")
	said(t, o, all(handIdeas(o, false)), "noKing")

	o = bidding(strong)
	if h = coach.Suggest(*o); *h.Bid < tarot.Garde {
		t.Errorf("strong hand: %v", *h.Bid)
	}
	said(t, o, h.Reasons, "threeOudlers")
	said(t, o, all(handIdeas(o, true)), "manyTrumps", "highTrumps", "kings", "threeOudlers")
	said(t, o, all(handIdeas(bidding("T21 T9 T8 T7 T5 T1 S2 S3 S4 H5 H6 H7 H8 C1 C2 C3 C4 C5"), true)),
		"twoOudlers", "averageTrumps", "bidVoid")
	said(t, o, all(handIdeas(bidding("T21 T9 T8 T7 T5 T2 S2 S3 S4 H5 H6 H7 H8 C1 C2 C3 C4 C5"), true)), "oneOudler")
	s := study{o: o, kind: kindBid}
	said(t, o, all(s.bidIdeas(ai.Option{Bid: tarot.GardeSans, Win: 0.8})), "skipDog", "chance")

	d := dealt(t, 4, weak, "")
	check(t, d.Bid(0, tarot.Petite))
	next := d.Observe(1)
	s = study{o: &next, kind: kindBid, options: []ai.Option{{Bid: tarot.Pass}, {Bid: tarot.Garde}}}
	said(t, &next, all(s.bidIdeas(s.options[0])), "alreadyBid")

	// Bold contracts are only advised when they are nearly sure.
	s.options = []ai.Option{{Bid: tarot.Pass}, {Bid: tarot.Garde, Value: 40, Win: 0.6}, {Bid: tarot.GardeSans, Value: 50, Win: 0.6}}
	if got := s.prudent(s.options[2]).Bid; got != tarot.Garde {
		t.Errorf("prudent: %v", got)
	}

}

func TestBidReview(t *testing.T) {
	quick(t, 100)
	coach := New(tarot.NewRand(1))
	bidding := func(hand string) *tarot.Observation {
		o := dealt(t, 4, hand, "").Observe(0)
		return &o
	}
	o := bidding(weak)
	f := coach.Review(*o, Action{Kind: kindBid, Bid: tarot.Garde})
	if f.Verdict != verdictMistake {
		t.Errorf("Garde with a weak hand: %s", f.Verdict)
	}
	said(t, o, f.Reasons, "cost")
	if f = coach.Review(*bidding(strong), Action{Kind: kindBid, Bid: tarot.Pass}); f.Verdict != verdictMistake {
		t.Errorf("passing with a strong hand: %s", f.Verdict)
	}
	if f = coach.Review(*bidding(weak), Action{Kind: kindBid, Bid: tarot.Pass}); f.Verdict != verdictOK {
		t.Errorf("passing with a weak hand: %s", f.Verdict)
	}
}

func TestCallAdvice(t *testing.T) {
	quick(t, 100)
	hand := "T21 T18 T15 T12 T9 T6 S13 S5 S6 H14 H3 H4 C2 C3 D5"
	d := dealt(t, 5, hand, "")
	check(t, d.Bid(0, tarot.Garde))
	for d.Phase() == tarot.Bidding {
		check(t, d.Bid(d.Turn(), tarot.Pass))
	}
	o := d.Observe(0)
	h := New(tarot.NewRand(1)).Suggest(o)
	if h.Kind != kindCall || *h.Card == one("H14") {
		t.Errorf("call: %v", *h.Card)
	}
	said(t, &o, all(callIdeas(&o, one("S14"))), "callMissing", "callQueen", "callSome")
	void := o
	void.Hand = set("S14 H14 D14 T5 T6 T8 T9 T10")
	said(t, &void, all(callIdeas(&void, one("C14"))), "callVoid")
	void.Hand = set("S14 H14 D14 C14 T5 T6 T8 T9 T10 S13")
	said(t, &void, all(callIdeas(&void, one("S13"))), "callOwn", "callLower")

	f := New(tarot.NewRand(1)).Review(o, Action{Kind: kindCall, Card: one("H14")})
	if f.Verdict != verdictMistake {
		t.Errorf("calling one's own king: %s", f.Verdict)
	}
	said(t, &o, f.Reasons, "calledOwn")
}

func TestDiscardAdvice(t *testing.T) {
	quick(t, 160)
	d := taken(t, dealt(t, 4, "T21 T19 T17 T14 T12 T9 T6 T1 S14 S13 S7 S6 H13 H3 H4 D14 D5 C2", "C5 C9 D2 D7 H7 T3"), tarot.Garde, "")
	o := d.Observe(0)
	coach := New(tarot.NewRand(3))
	h := coach.Suggest(o)
	pile := tarot.SetOf(h.Cards...)
	if h.Kind != kindDiscard || pile.Len() != 6 || !o.DiscardChoices.Contains(pile) {
		t.Fatalf("discard: %v", h.Cards)
	}
	said(t, &o, h.Reasons)
	ideas := func(cards string) []Reason {
		return all(discardIdeas(&o, ai.Option{Cards: set(cards).Cards()}))
	}
	said(t, &o, ideas("C2 C5 C9 H3 H4 H13"), "discardVoid", "discardSafe", "keepMarriage")
	said(t, &o, ideas("C2 C5 C9 D2 D5 D7"), "discardVoid", "discardSmall")
	said(t, &o, ideas("H13 H3 H4 H7 S13 S7"), "discardPoints")
	two := o
	two.Hand = set("T21 T19 S14 S12 S7 H14 H3 H4 D14 D5 D6 C14 C2 C3")
	said(t, &two, all(discardIdeas(&two, ai.Option{Cards: set("S12 H3 H4 D5 C2 C3").Cards()})), "simulated")
	two.Hand = set("T21 T19 T17 T14 T12 T9 T6 T1 S14 S13 S7 S6 S2 S3 C2 C3 C4 D3 D4 D5")
	said(t, &two, all(discardIdeas(&two, ai.Option{Cards: set("C2 C3 C4 D3 D4 D5").Cards()})), "discardVoids", "keepLong")
	said(t, &two, all(discardIdeas(&two, ai.Option{Cards: set("C2 C3 C4 D3 D4 T6").Cards()})), "discardTrumps")
	said(t, &two, all(discardIdeas(&two, ai.Option{Cards: set("C2 C3 C4 D3 D4 D5").Cards(), Chelem: true, Slam: 0.95})),
		"slamLikely", "slamStakes")

	bad := set("S13 S6 H3 D5 C9 C5").Cards()
	f := coach.Review(o, Action{Kind: kindDiscard, Cards: bad})
	if f.Verdict != verdictMistake {
		t.Errorf("splitting king and queen: %s", f.Verdict)
	}
	said(t, &o, all(discardCons(&o, bad, set("C2 C5 C9 H3 H4 H13").Cards())), "voidMissed", "marriageSplit", "queenKept")
	if f = coach.Review(o, Action{Kind: kindDiscard, Cards: h.Cards}); f.Verdict == verdictMistake {
		t.Error("following the advice is a mistake")
	}
	if f = coach.Review(o, Action{Kind: kindDiscard, Cards: h.Cards, Chelem: true}); f.Verdict != verdictMistake {
		t.Error("announcing a slam here is not a mistake")
	}
}

func TestSlamAdvice(t *testing.T) {
	quick(t, 100)
	o := taken(t, dealt(t, 4, sure, ""), tarot.GardeSans, "").Observe(0)
	coach := New(tarot.NewRand(1))
	h := coach.Suggest(o)
	if h.Kind != kindAnnounce || !h.Chelem {
		t.Errorf("a certain slam is not advised: %+v", h)
	}
	said(t, &o, h.Reasons, "slamLikely", "slamStakes")
	o = taken(t, dealt(t, 4, strong, ""), tarot.GardeSans, "").Observe(0)
	if h = coach.Suggest(o); h.Chelem {
		t.Error("a slam is advised with a hand that loses tricks")
	}
	said(t, &o, all(slamIdeas(ai.Option{Slam: 0.2})), "slamUnlikely")
	o = taken(t, dealt(t, 4, weak, ""), tarot.GardeSans, "").Observe(0)
	said(t, &o, coach.Suggest(o).Reasons, "slamNever", "slamStakes")
	f := coach.Review(o, Action{Kind: kindAnnounce, Chelem: true})
	if f.Verdict != verdictMistake {
		t.Errorf("a slam with a weak hand: %s", f.Verdict)
	}
	said(t, &o, f.Reasons, "slamNever")
	s := study{o: &o, kind: kindAnnounce}
	said(t, &o, all(s.judgeSlam(true, 0.3).cons), "slamTooBold")
}

func TestForcedAndIdle(t *testing.T) {
	coach := New(tarot.NewRand(1))
	p := position{players: 4, seat: 1, hand: "H3 T4 T5", out: "H5 H6 H14 S2 S5 S4 T9 T10", trick: "0:H7"}
	o := p.observe()
	h := coach.Suggest(*o)
	said(t, o, h.Reasons, "onlyCard", "mustFollow")
	if f := coach.Review(*o, Action{Kind: kindPlay, Card: one("H3")}); f.Verdict != verdictOK || len(f.Reasons) > 0 {
		t.Errorf("forced card: %+v", f)
	}
	o.Turn = 2
	if h = coach.Suggest(*o); h.Kind != kindNone {
		t.Errorf("not my turn: %+v", h)
	}
	if f := coach.Review(*o, Action{Kind: kindPlay, Card: one("H3")}); f.Verdict != verdictOK {
		t.Errorf("not my turn: %+v", f)
	}
}

// TestHintThenReview: the work of the hint serves for the review, even with another
// coach, as in the game; and the answers do not depend on this memory.
func TestHintThenReview(t *testing.T) {
	d := taken(t, dealt(t, 4, strong, ""), tarot.GardeSans, "")
	check(t, d.Announce(0, false))
	o := d.Observe(0)
	quick(t, 400)
	h := New(tarot.NewRand(5)).Suggest(o)
	begin := time.Now()
	f := New(tarot.NewRand(5)).Review(o, Action{Kind: kindPlay, Card: *h.Card})
	if spent := time.Since(begin); spent > 20*time.Millisecond {
		t.Errorf("the review took %v after the hint", spent)
	}
	if f.Verdict == verdictMistake || *f.Best.Card != *h.Card {
		t.Errorf("following the advice: %+v", f)
	}
	for range len(notebook.pages) {
		New(tarot.NewRand(6)).Suggest(dealt(t, 4, weak, "").Observe(0))
		New(tarot.NewRand(7)).Suggest(dealt(t, 4, sure, "").Observe(0))
	}
	notebook.pages = [6]page{}
	if again := New(tarot.NewRand(5)).Suggest(o); *again.Card != *h.Card {
		t.Error("the advice depends on the notebook")
	}
}
