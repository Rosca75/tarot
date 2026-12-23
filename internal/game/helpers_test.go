package game

import (
	"encoding/json"
	"math/rand/v2"
	"regexp"
	"slices"
	"testing"

	"tarot/internal/ai"
	"tarot/internal/coach"
	"tarot/internal/tarot"
)

// wildAI plays any legal action, fast, and bids often so that deals get played.
type wildAI struct{ rng *rand.Rand }

func (a *wildAI) Bid(o tarot.Observation) tarot.Bid {
	if a.rng.IntN(3) > 0 {
		return tarot.Pass
	}
	return o.LegalBids[a.rng.IntN(len(o.LegalBids))]
}
func (a *wildAI) Call(o tarot.Observation) tarot.Card {
	return o.Callable[a.rng.IntN(len(o.Callable))]
}
func (a *wildAI) Discard(o tarot.Observation) ([]tarot.Card, bool) {
	return pickDiscard(a.rng, o.DiscardChoices, o.DiscardCount), a.rng.IntN(20) == 0
}
func (a *wildAI) Announce(tarot.Observation) bool { return a.rng.IntN(20) == 0 }
func (a *wildAI) Play(o tarot.Observation) (tarot.Card, tarot.Poignee) {
	p := tarot.NoPoignee
	if len(o.AvailablePoignees) > 0 && a.rng.IntN(2) == 0 {
		p = o.AvailablePoignees[0]
	}
	return o.LegalCards.Nth(a.rng.IntN(o.LegalCards.Len())), p
}

// pickDiscard draws a legal discard: ordinary cards first, then trumps.
func pickDiscard(rng *rand.Rand, choices tarot.CardSet, n int) []tarot.Card {
	trumps := choices.OfSuit(tarot.Trumps)
	plain := choices.Minus(trumps).Cards()
	rng.Shuffle(len(plain), func(i, j int) { plain[i], plain[j] = plain[j], plain[i] })
	return append(plain, trumps.Cards()...)[:n]
}

// quietCoach is a coach that costs nothing.
type quietCoach struct{}

func (quietCoach) Suggest(tarot.Observation) coach.Hint { return coach.Hint{} }
func (quietCoach) Review(_ tarot.Observation, a coach.Action) coach.Feedback {
	return coach.Feedback{Verdict: "ok", Kind: a.Kind}
}

// wild plugs the fast players into a match.
func wild(m *Match) {
	m.newAI = func(_ ai.Level, rng *rand.Rand) ai.Player { return &wildAI{rng} }
	m.newCoach = func(*rand.Rand) advisor { return quietCoach{} }
}

// action is one request to a match, chosen from its view only.
type action func(m *Match) ([]Event, *coach.Feedback, error)

func advance(m *Match) ([]Event, *coach.Feedback, error) {
	e, err := m.Advance()
	return e, nil, err
}

// script chooses what a human would do next, from what the view offers.
func script(rng *rand.Rand, v View) action {
	switch v.Awaiting {
	case AwaitBid:
		name := v.LegalBids[0]
		if rng.IntN(3) == 0 {
			name = v.LegalBids[rng.IntN(len(v.LegalBids))]
		}
		var b tarot.Bid
		_ = b.UnmarshalText([]byte(name))
		return func(m *Match) ([]Event, *coach.Feedback, error) { return m.Bid(b) }
	case AwaitCall:
		c := v.Callable[rng.IntN(len(v.Callable))]
		return func(m *Match) ([]Event, *coach.Feedback, error) { return m.Call(c) }
	case AwaitDiscard:
		cards := pickDiscard(rng, tarot.SetOf(v.Discard.Allowed...), v.Discard.Count)
		chelem := rng.IntN(20) == 0
		return func(m *Match) ([]Event, *coach.Feedback, error) { return m.Discard(cards, chelem) }
	case AwaitAnnounce:
		chelem := rng.IntN(20) == 0
		return func(m *Match) ([]Event, *coach.Feedback, error) { return m.Announce(chelem) }
	case AwaitPlay:
		c, p := v.LegalCards[rng.IntN(len(v.LegalCards))], tarot.NoPoignee
		if len(v.Poignees) > 0 && rng.IntN(2) == 0 {
			p = tarot.Poignee(v.Poignees[0])
		}
		return func(m *Match) ([]Event, *coach.Feedback, error) { return m.Play(c, p) }
	case AwaitNextDeal:
		return func(m *Match) ([]Event, *coach.Feedback, error) {
			e, err := m.NextDeal()
			return e, nil, err
		}
	}
	return advance
}

var cardName = regexp.MustCompile(`"(S(?:1[0-4]|[1-9])|H(?:1[0-4]|[1-9])|D(?:1[0-4]|[1-9])|C(?:1[0-4]|[1-9])|T(?:2[01]|1[0-9]|[1-9])|EX)"`)

// knownCards is everything the human has had a right to see in this deal,
// computed from the real deal.
func knownCards(m *Match) tarot.CardSet {
	d := m.deal
	if d == nil {
		return tarot.CardSet{}
	}
	if d.Phase() == tarot.Scored {
		return tarot.AllCards()
	}
	known := d.Hand(Human)
	if m.dogNotTaken(Human) {
		known = known.Minus(d.Dog().Minus(d.DealtHand(Human)))
	}
	if d.DogShown() {
		known = known.Union(d.Dog())
	}
	if d.Taker() == Human {
		known = known.Union(d.DiscardPile())
	}
	known = known.Union(d.DiscardedTrumps())
	for _, t := range append(d.Tricks(), d.CurrentTrick()) {
		for _, p := range t.Plays {
			known.Add(p.Card)
		}
	}
	for _, p := range d.ShownPoignees() {
		known = known.Union(tarot.SetOf(p.Cards...))
	}
	if c := d.CalledCard(); c != tarot.NoCard {
		known.Add(c)
	}
	return known
}

// checkNoLeak serialises what leaves Go and looks for cards or sides that the
// human must not know.
func checkNoLeak(t *testing.T, m *Match, v View, events []Event) {
	t.Helper()
	if v.Awaiting == AwaitCall {
		v.Callable = nil // names of cards, not knowledge of where they are
	}
	data, err := json.Marshal(struct {
		V View
		E []Event
	}{v, events})
	if err != nil {
		t.Fatal(err)
	}
	known := knownCards(m)
	for _, found := range cardName.FindAllStringSubmatch(string(data), -1) {
		c, err := tarot.ParseCard(found[1])
		if err != nil || !known.Has(c) {
			t.Fatalf("card %s leaked (phase %s): %s", found[1], v.Phase, data)
		}
	}
	d := m.deal
	if d == nil || d.Phase() == tarot.Scored {
		return
	}
	if v.Result != nil || v.Config.Seed != 0 {
		t.Fatalf("result or seed visible too early")
	}
	checkSides(t, d, v, events)
}

// checkSides verifies that a secret partner stays secret.
func checkSides(t *testing.T, d *tarot.Deal, v View, events []Event) {
	t.Helper()
	iAm := d.Partner() == Human && d.Phase() != tarot.Calling
	if d.SidesKnown() || iAm || d.Players() < 5 {
		return
	}
	if v.Partner != -1 || v.IAmPartner {
		t.Fatalf("partner %d revealed: %+v", d.Partner(), v)
	}
	ownCall := d.Taker() == Human && d.DealtHand(Human).Has(d.CalledCard())
	for _, s := range v.Seats {
		if s.Role == "partner" || (s.Role == "defender" && s.Seat != Human && !ownCall) {
			t.Fatalf("role %s of seat %d gives the sides away (phase %s)", s.Role, s.Seat, v.Phase)
		}
	}
	if c := v.Coach; c != nil && !ownCall && (c.SidesKnown || c.AttackPoints+c.DefencePoints != 0) {
		t.Fatalf("coach totals while the sides are secret: %+v", c)
	}
	if slices.ContainsFunc(events, func(e Event) bool { return e.Type == evPartnerRevealed }) {
		t.Fatalf("partnerRevealed while the sides are secret")
	}
}
