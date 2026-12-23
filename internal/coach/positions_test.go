package coach

import (
	"strings"
	"testing"

	"tarot/internal/tarot"
)

// position is a moment of the play, reduced to what matters: my hand, the cards still in
// the other hands, and the trick on the table. Every other card has been played.
type position struct {
	players int
	seat    int // me; the taker is seat 0
	partner int // 0: none (three or four players); -1: secret; otherwise a seat
	called  string
	hand    string
	out     string   // cards in the other hands
	trick   string   // "seat:card" in order
	past    []string // finished tricks that taught something, in the same form
	lost    bool     // every trick was won by the taker (seat 1 otherwise)
}

// plays reads "0:H14 1:H3".
func plays(text string) (list []tarot.Play) {
	for _, move := range strings.Fields(text) {
		list = append(list, tarot.Play{Seat: int(move[0] - '0'), Card: one(move[2:])})
	}
	return list
}

// observe builds what I see. The cards that are gone were each played in a trick of
// their own, which says nothing about the other hands.
func (p position) observe() *tarot.Observation {
	o := &tarot.Observation{Players: p.players, Seat: p.seat, Turn: p.seat, Phase: tarot.Playing, Dealer: p.players - 1,
		Hand: set(p.hand), Contract: tarot.GardeSans, Called: tarot.NoCard, Partner: -1, TakerAlone: p.players < 5}
	if p.players == 5 {
		o.Called, o.Partner = one(p.called), max(p.partner, -1)
		o.IAmPartner = p.partner == p.seat
	}
	winner := 1
	if p.lost {
		winner = 0
	}
	gone := tarot.AllCards().Minus(o.Hand).Minus(set(p.out))
	for _, text := range p.past {
		trick := tarot.Trick{Plays: plays(text), Winner: winner}
		for _, play := range trick.Plays {
			gone.Remove(play.Card)
		}
		o.Tricks = append(o.Tricks, trick)
	}
	o.Trick = tarot.Trick{Plays: plays(p.trick), Winner: tarot.TrickWinner(plays(p.trick))}
	for _, play := range o.Trick.Plays {
		gone.Remove(play.Card)
	}
	for !gone.IsEmpty() {
		o.Tricks = append(o.Tricks, tarot.Trick{Plays: []tarot.Play{{Seat: p.seat, Card: gone.Pop()}}, Winner: winner})
	}
	share := set(p.out).Len() / (p.players - 1)
	for s := range p.players {
		o.Counts = append(o.Counts, share)
		if s == p.seat {
			o.Counts[s] = o.Hand.Len()
		}
	}
	o.LegalCards = tarot.LegalPlays(o.Hand, o.Trick.Plays, tarot.NoCard)
	return o
}

// example is a position, a card, and what must be said about it.
type example struct {
	code string
	card string // the card judged
	best string // for the mistakes: the advised card
	position
}

// good reasons to play a card.
var goodMoves = []example{
	{"mustFollow", "H3", "", position{players: 4, seat: 1, hand: "H3 H12 T4 T5", out: "H5 H6 H14 S2 S3 S4 T9 T10", trick: "0:H7"}},
	{"mustTrump", "T4", "", position{players: 4, seat: 1, hand: "S3 S12 T4 T5", out: "H5 H6 H14 S2 S5 S4 T9 T10", trick: "0:H7"}},
	{"mustGoOver", "T11", "", position{players: 4, seat: 1, hand: "S3 T11 T4 T5", out: "H5 H6 H14 S2 S5 S4 T9 T12", trick: "0:T10"}},
	{"cannotGoOver", "T4", "", position{players: 4, seat: 1, hand: "S3 S12 T4 T5", out: "H5 H6 H14 S2 S5 S4 T9 T10", trick: "0:T20"}},
	{"freeDiscard", "S3", "", position{players: 4, seat: 1, hand: "S3 S12 C4 C5", out: "H5 H6 H14 S2 S5 S4 T9 T10", trick: "0:H7"}},
	{"winsSure", "T21", "", position{players: 4, seat: 1, hand: "T21 S12", out: "H5 H6 S2 S5 T9 T10", trick: "0:H7"}},
	{"lastWins", "H14", "", position{players: 4, seat: 3, hand: "H14 H2 S12", out: "H5 H6 S2 S5 T9 T10", trick: "0:H7 1:H3 2:H4"}},
	{"higherGone", "T18", "", position{players: 4, seat: 0, hand: "T18 T3 S12", out: "H5 H6 S2 S5 T9 T10"}},
	{"trumpsGone", "H12", "", position{players: 4, seat: 0, hand: "H12 S3", out: "H5 H6 S2 S5 S9 C9"}},
	{"masterSuit", "H12", "", position{players: 4, seat: 3, hand: "H12 H4", out: "H5 H6 S2 S5 T9 C9", trick: "1:H7 2:H8"}},
	{"cashEarly", "H14", "", position{players: 4, seat: 0, hand: "H14 S3 S4", out: "H1 H5 H6 H7 H8 H9 S2 S5 T9"}},
	{"takePoints", "T21", "", position{players: 4, seat: 3, hand: "T21 S12", out: "H5 H6 S2 S5 T9 T10", trick: "0:H14 1:H3 2:H4"}},
	{"cheapWinner", "T11", "", position{players: 4, seat: 3, hand: "T21 T11 S12", out: "H5 H6 S2 S5 T9 T10", trick: "0:H14 1:H3 2:H4"}},
	{"cheapRuff", "T11", "", position{players: 4, seat: 3, hand: "T19 T11 S12", out: "H5 H6 S2 S5 T9 T20", trick: "1:H14 2:H3"}},
	{"noOverruff", "T20", "", position{players: 4, seat: 3, hand: "T20 T11 S12", out: "H5 S2 S5 S6 T15 T21", trick: "1:D5 2:D6",
		past: []string{"1:T17 0:T16"}}},
	{"catchPetit", "T5", "", position{players: 4, seat: 2, hand: "T5 S12 S3", out: "H5 H6 S2 S5 T9 T10", trick: "3:H7 0:T1 1:H4"}},
	{"savePetit", "T21", "", position{players: 4, seat: 2, hand: "T21 S12 S3", out: "H5 H6 S2 S5 T9 T10", trick: "1:T1"}},
	{"petitHome", "T1", "", position{players: 4, seat: 3, hand: "T1 T5 S12", out: "H5 H6 S2 S5 T9 T10", trick: "0:H7 1:H3 2:H4"}},
	{"keepPetit", "T5", "", position{players: 4, seat: 3, hand: "T1 T5 S12", out: "H5 H6 S2 S5 T9 T10", trick: "1:H7 2:H8"}},
	{"feedSure", "H13", "", position{players: 4, seat: 3, hand: "H13 H2 S12", out: "H5 H6 S2 S5 T9 T10", trick: "0:H7 1:H14 2:H4"}},
	{"feedLikely", "H13", "", position{players: 4, seat: 3, hand: "H13 H2 S12", out: "H14 H6 S2 S5 T9 T10", trick: "1:T8 2:H4"}},
	{"letPartner", "H2", "", position{players: 4, seat: 1, hand: "H9 H2 S12", out: "H14 H6 S2 S5 T9 T10", trick: "0:H13"}},
	{"giveLittle", "H2", "", position{players: 4, seat: 3, hand: "H13 H2 S12", out: "H5 H6 S2 S5 T9 T10", trick: "0:H14 1:H3 2:H4"}},
	{"nothingToGive", "H2", "", position{players: 4, seat: 3, hand: "H9 H2 S12", out: "H5 H6 S2 S5 T9 T10", trick: "0:H14 1:H3 2:H4"}},
	{"riskLittle", "H2", "", position{players: 4, seat: 2, hand: "H9 H2 S12", out: "H5 H12 S2 S5 T9 T10", trick: "1:H8"}},
	{"riskLittle", "H9", "", position{players: 4, seat: 2, hand: "H9 S12 S13", out: "H5 H12 S2 S5 T9 T10", trick: "1:H8"}},
	{"petitChance", "T1", "", position{players: 4, seat: 1, hand: "T1 T4 S12", out: "H5 H6 S2 S5 T9 T10"}},
	{"petitChance", "T1", "", position{players: 4, seat: 3, hand: "T1 T4 S12", out: "H5 H6 S2 S5 T9 T10", trick: "1:H7 2:H8"}},
	{"cheapestLoss", "H12", "", position{players: 4, seat: 3, hand: "H13 H12 S12", out: "H5 H6 S2 S5 T9 T10", trick: "0:H14 1:H3 2:H4"}},
	{"keepHigh", "H2", "", position{players: 4, seat: 3, hand: "H13 H2 S12", out: "H14 H6 S2 S5 T9 T10", trick: "1:H7 2:H3"}},
	{"excuseSaves", "EX", "", position{players: 4, seat: 3, hand: "EX H13 S12 S2", out: "H5 H6 S3 S5 T9 T10", trick: "0:H14 1:H3 2:H4"}},
	{"excuseTrump", "EX", "", position{players: 4, seat: 1, hand: "EX T16 S2", out: "H5 H6 S3 S5 T9 T10", trick: "0:H14"}},
	{"cannotBeat", "H2", "", position{players: 4, seat: 1, hand: "H4 H2 S2", out: "H5 H6 S3 S5 T9 T10", trick: "3:H7 0:H3"}},
	{"excuseNow", "EX", "", position{players: 4, seat: 1, hand: "EX S12", out: "H5 H6 S3 S5 T9 T10", trick: "0:H14", lost: true}},
	{"excuseFree", "EX", "", position{players: 4, seat: 1, hand: "EX S12 T5", out: "H5 H6 S3 S5 T9 T10", trick: "0:H14"}},
	{"excuseLead", "EX", "", position{players: 4, seat: 1, hand: "EX S12 T5", out: "H5 H6 S3 S5 T9 T10"}},
	{"huntPetit", "T21", "", position{players: 4, seat: 0, hand: "T21 T5 S12", out: "H5 H6 S3 S5 T1 T10"}},
	{"drawTrumps", "T5", "", position{players: 4, seat: 0, hand: "T21 T5 S12", out: "H5 H6 S3 S5 T9 T10"}},
	{"helpTrumps", "T5", "", position{players: 5, seat: 2, partner: 2, called: "H14", hand: "T5 S12 H14", out: "H5 H6 S3 S5 T9 T10 D2 D3"}},
	{"forceTaker", "H3", "", position{players: 4, seat: 1, hand: "H3 H4 S12", out: "H5 H6 S3 S5 T9 T10", past: []string{"3:H9 0:T4"}}},
	{"returnSuit", "H3", "", position{players: 4, seat: 1, hand: "H3 S4 S12", out: "H5 H6 S3 S5 T9 T10", past: []string{"3:H9 0:H10"}}},
	{"longSuit", "D3", "", position{players: 4, seat: 0, hand: "D3 D4 D6 D9 S4 S12", out: "D5 H6 S3 S5 T9 T10"}},
	{"leadLong", "D3", "", position{players: 4, seat: 1, hand: "D3 D4 D6 D9 S4 S12", out: "D5 H6 S3 S5 T9 T10"}},
	{"voidSoon", "D3", "", position{players: 4, seat: 1, hand: "D3 T4 S4 S12", out: "D5 H6 S3 S5 T9 T10"}},
	{"keepHonours", "S4", "", position{players: 4, seat: 1, hand: "D3 T4 S4 S12", out: "D5 H6 S13 S5 T9 T10"}},
	{"smallLead", "S4", "", position{players: 4, seat: 1, hand: "D3 T4 S4 S12", out: "D5 H6 S13 S5 T9 T10"}},
}

// what a card does wrong.
var badMoves = []example{
	{"excuseLate", "S12", "EX", position{players: 4, seat: 1, hand: "EX S12", out: "H5 H6 S3 S5 T9 T10", lost: true}},
	{"excuseWasted", "EX", "H3", position{players: 4, seat: 1, hand: "EX S12 H3 H4", out: "H5 H6 S3 S5 T9 T10", trick: "2:H4 3:H8 0:H14"}},
	{"excuseLed", "EX", "H3", position{players: 4, seat: 1, hand: "EX S12 H3 H4", out: "H5 H6 S3 S5 T9 T10"}},
	{"petitRisked", "T1", "T5", position{players: 4, seat: 3, hand: "T1 T5 S12", out: "H5 H6 S2 S5 T9 T10", trick: "1:H7 2:H8"}},
	{"petitMissed", "EX", "T9", position{players: 4, seat: 2, hand: "T9 EX S9", out: "H5 H6 S2 S5 T10 T11", trick: "3:H3 0:T1 1:H4"}},
	{"gavePoints", "H13", "H2", position{players: 4, seat: 3, hand: "H13 H2 S12", out: "H5 H6 S2 S5 T9 T10", trick: "0:H14 1:H3 2:H4"}},
	{"gaveMaster", "H13", "H2", position{players: 4, seat: 1, hand: "H13 H2 S12", out: "H5 H6 S2 S5 T9 T10", trick: "0:H14"}},
	{"exposed", "H13", "H2", position{players: 4, seat: 3, hand: "H13 H2 S12", out: "H14 H6 S2 S5 T9 T10", trick: "1:H7 2:H3"}},
	{"ruffedLead", "H13", "S2", position{players: 4, seat: 1, hand: "H13 H2 S2", out: "H14 H6 S3 S5 T9 T10", past: []string{"3:H9 0:T4"}}},
	{"trumpTooHigh", "T21", "T11", position{players: 4, seat: 3, hand: "T21 T11 S12", out: "H5 H6 S2 S5 T9 T10", trick: "0:H14 1:H3 2:H4"}},
	{"feedMissed", "H2", "H13", position{players: 4, seat: 3, hand: "H13 H2 S12", out: "H5 H6 S2 S5 T9 T10", trick: "0:H7 1:H14 2:H4"}},
	{"winMissed", "H2", "H14", position{players: 4, seat: 3, hand: "H14 H2 S12", out: "H5 H6 S2 S5 T9 T10", trick: "0:H13 1:H3 2:H4"}},
	{"trumpLead", "T5", "S4", position{players: 4, seat: 1, hand: "T5 S4 S12 H3", out: "H5 H6 S2 S5 T9 T10"}},
}

// find returns an idea by its code.
func find(ideas []idea, code string) *idea {
	for i := range ideas {
		if ideas[i].Code == code {
			return &ideas[i]
		}
	}
	return nil
}

// TestPlayReasons checks the ideas about cards in made-up positions.
func TestPlayReasons(t *testing.T) {
	judge := func(e example, ideas func(*facts) []idea) {
		o := e.observe()
		if !o.LegalCards.Has(one(e.card)) {
			t.Errorf("%s: %s is not legal", e.code, e.card)
			return
		}
		found := find(ideas(newFacts(o)), e.code)
		if found == nil {
			t.Errorf("%s is not said about %s: %v", e.code, e.card, ideas(newFacts(o)))
			return
		}
		if bad := badReason(found.Reason, o.Seat, o.Players); bad != "" {
			t.Error(bad)
		}
		covered[e.code] = true
	}
	for _, e := range goodMoves {
		judge(e, func(f *facts) []idea { return f.pros(one(e.card)) })
	}
	for _, e := range badMoves {
		judge(e, func(f *facts) []idea { return f.cons(one(e.card), one(e.best)) })
	}
}

// Situations where a tempting sentence would be false: it must not be said.
func TestReasonsNotSaid(t *testing.T) {
	quiet := []example{
		// The 19 is still out: the 18 is no master.
		{"higherGone", "T18", "", position{players: 4, seat: 0, hand: "T18 T3 S12", out: "H5 H6 S2 S5 T9 T19"}},
		// A defender still has a trump.
		{"trumpsGone", "H12", "", position{players: 4, seat: 0, hand: "H12 S3", out: "H5 H6 S2 S5 T2 C9"}},
		// Seat 1 is the secret partner of the taker, perhaps: no word about sides.
		{"feedSure", "H13", "", position{players: 5, seat: 3, partner: -1, called: "S14", hand: "H13 H2", out: "S14 H6 S2 S5",
			trick: "0:H7 1:H14 2:H4"}},
		// The side has won every trick: the Excuse waits for the last one.
		{"excuseNow", "EX", "", position{players: 4, seat: 1, hand: "EX S12", out: "H5 H6 S3 S5 T9 T10", trick: "0:H14"}},
		// The Petit is no small trump to spend, nor a trump that makes others fall.
		{"cheapRuff", "T1", "", position{players: 4, seat: 0, hand: "T1 T2 T8 S12", out: "H5 S3 S5 T9 T10 T11", trick: "3:H7"}},
		{"drawTrumps", "T1", "", position{players: 4, seat: 0, hand: "T21 T1 S12", out: "H5 H6 S3 S5 T9 T10"}},
		{"helpTrumps", "T1", "", position{players: 5, seat: 2, partner: 2, called: "H14", hand: "T1 S12 H14", out: "H5 H6 S3 S5 T9 T10 D2 D3"}},
		// "Play small" would be absurd about a queen.
		{"letPartner", "H13", "", position{players: 4, seat: 1, hand: "H13 H2 S12", out: "H5 H6 S2 S5 T9 T10", trick: "0:H14"}},
		// The taker may overruff: the Petit is not safe.
		{"petitHome", "T1", "", position{players: 4, seat: 3, hand: "T1 S12", out: "H5 H6 S3 S5 T9 T10", trick: "1:H7 2:H8"}},
	}
	for _, e := range quiet {
		if find(newFacts(e.observe()).pros(one(e.card)), e.code) != nil {
			t.Errorf("%s should not be said about %s", e.code, e.card)
		}
	}
	// A partner is known to ruff: the queen under the king is a good gift.
	ruff := position{players: 4, seat: 1, hand: "H13 H2 S12", out: "H5 H6 S2 S5 T9 T10", trick: "0:H14", past: []string{"0:H9 2:T4"}}
	if find(newFacts(ruff.observe()).cons(one("H13"), one("H2")), "gaveMaster") != nil {
		t.Error("a queen for a partner who ruffs is called a mistake")
	}
}
