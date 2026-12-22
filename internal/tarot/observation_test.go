package tarot

import (
	"encoding/json"
	"math/rand/v2"
	"reflect"
	"regexp"
	"testing"
)

// action is one step of a deal, recorded so that it can be played again.
type action struct {
	phase   Phase
	seat    int
	bid     Bid
	card    Card
	poignee Poignee
	cards   []Card
	chelem  bool
}

// record plays a random deal up to a random point and returns its actions.
func record(t *testing.T, d *Deal, rng *rand.Rand) []action {
	var log []action
	for stop := rng.IntN(130); stop > 0 && !d.Over(); stop-- {
		a := action{phase: d.Phase(), seat: d.Turn()}
		shown := len(d.poignees)
		plays := append([]Play{}, d.trick.Plays...)
		step(t, d, rng, randomCard)
		switch a.phase {
		case Bidding:
			a.bid = d.bids[len(d.bids)-1].Bid
		case Calling:
			a.card = d.called
		case Discarding, Announcing:
			a.cards, a.chelem = d.discard.Cards(), d.chelem
		case Playing:
			a.card = d.trick.Plays[len(plays)].Card
			if len(d.poignees) > shown {
				a.poignee = d.poignees[shown].Level
			}
		}
		log = append(log, a)
	}
	return log
}

// replayActions performs recorded actions on another deal and returns the trick
// results; ok is false if one of the actions is not allowed there.
func replayActions(d *Deal, log []action) (results []TrickResult, ok bool) {
	for _, a := range log {
		var err error
		switch a.phase {
		case Bidding:
			err = d.Bid(a.seat, a.bid)
		case Calling:
			err = d.Call(a.seat, a.card)
		case Discarding:
			err = d.Discard(a.seat, a.cards, a.chelem)
		case Announcing:
			err = d.Announce(a.seat, a.chelem)
		case Playing:
			err = d.Play(a.seat, a.card, a.poignee)
		case TrickDone:
			var r TrickResult
			r, err = d.CollectTrick()
			results = append(results, r)
		}
		if err != nil {
			return nil, false
		}
	}
	return results, true
}

// TestObservationCannotCheat is the strongest proof that nothing leaks. Two
// cards that a player has never seen are exchanged from the very start, and the
// same game is played again. If that is possible, the player lives exactly the
// same story in both worlds, so their observation must be identical: whatever
// the player computes from it, they cannot tell the two worlds apart.
func TestObservationCannotCheat(t *testing.T) {
	compared, partnerMoved := 0, 0
	for players := 3; players <= 5; players++ {
		rng := NewRand(uint64(20 + players))
		for i := range 1500 {
			d := NewDeal(players, i%players, rng)
			log := record(t, d, rng)
			seat := rng.IntN(players)
			o := d.Observe(seat)
			unseen := o.Unseen()
			if unseen.Len() < 2 || d.Over() {
				continue
			}
			before, _ := replayActions(rebuild(t, d, NoCard, NoCard), log)
			for range 12 {
				a, b := unseen.Nth(rng.IntN(unseen.Len())), unseen.Nth(rng.IntN(unseen.Len()))
				other := rebuild(t, d, a, b)
				after, ok := replayActions(other, swapDiscard(log, a, b))
				if !ok || a == b || other.Cancelled() {
					continue // the two worlds do not tell the same story
				}
				if !samePublicEvents(d, other) {
					continue
				}
				if got := other.Observe(seat); !reflect.DeepEqual(o, got) {
					t.Fatalf("seat %d can tell %v from %v in phase %s\n%+v\n%+v", seat, a, b, d.Phase(), o, got)
				}
				if !reflect.DeepEqual(before, after) {
					t.Fatalf("the trick results tell %v from %v", a, b)
				}
				compared++
				if d.partner != other.partner {
					partnerMoved++
				}
			}
		}
	}
	t.Logf("%d pairs of worlds compared, %d with another secret partner", compared, partnerMoved)
	if compared < 5000 || partnerMoved < 100 {
		t.Error("not enough comparisons to prove anything")
	}
}

// samePublicEvents tells whether the cards deliberately shown to the whole table
// (dog, handfuls) are the same. Otherwise the player rightly sees a difference.
func samePublicEvents(a, b *Deal) bool {
	return (!a.DogShown() || a.dog == b.dog) && reflect.DeepEqual(a.poignees, b.poignees)
}

// rebuild deals the same cards again, with a and b exchanged.
func rebuild(t *testing.T, d *Deal, a, b Card) *Deal {
	swap := func(s CardSet) []Card { return swapCards(s.Cards(), a, b) }
	var hands [][]Card
	for s := range d.Players() {
		hands = append(hands, swap(d.dealt[s]))
	}
	other, err := NewDealFrom(d.Players(), d.dealer, hands, swap(d.dog))
	if err != nil {
		t.Fatal(err)
	}
	return other
}

func swapCards(list []Card, a, b Card) []Card {
	out := append([]Card{}, list...)
	for i, c := range out {
		switch c {
		case a:
			out[i] = b
		case b:
			out[i] = a
		}
	}
	return out
}

// swapDiscard exchanges the two cards in the secret discard only: they appear
// nowhere else in the actions, since the player has not seen them.
func swapDiscard(log []action, a, b Card) []action {
	out := append([]action{}, log...)
	for i := range out {
		out[i].cards = swapCards(out[i].cards, a, b)
	}
	return out
}

var cardName = regexp.MustCompile(`"([SHDC]\d+|T\d+|EX)"`)

// TestObservationNamesNoHiddenCard looks at the raw JSON: every card named in
// it must be one the player has seen, the called card, or one of the cards
// anybody may call. It also checks the fields one by one against the truth.
func TestObservationNamesNoHiddenCard(t *testing.T) {
	for players := 3; players <= 5; players++ {
		rng := NewRand(uint64(30 + players))
		for i := range 400 {
			d := NewDeal(players, i%players, rng)
			record(t, d, rng)
			for seat := range players {
				o := d.Observe(seat)
				known := o.Played().Union(d.hands[seat]).Union(d.DiscardedTrumps())
				known.Add(d.called)
				if d.DogShown() {
					known = known.Union(d.dog)
				}
				if seat == d.taker {
					known = known.Union(d.discard)
				}
				for _, p := range d.poignees {
					known = known.Union(SetOf(p.Cards...))
				}
				if d.phase == Calling && d.turn == seat {
					known = known.Union(SetOf(d.CallableCards()...))
				}
				b, err := json.Marshal(o)
				if err != nil {
					t.Fatal(err)
				}
				for _, m := range cardName.FindAllStringSubmatch(string(b), -1) {
					if c := cards(m[1])[0]; !known.Has(c) {
						t.Fatalf("seat %d can read %v in phase %s: %s", seat, c, d.phase, b)
					}
				}
				checkObservedFields(t, d, o)
			}
		}
	}
}

func checkObservedFields(t *testing.T, d *Deal, o Observation) {
	t.Helper()
	seat := o.Seat
	switch {
	case !d.DogShown() && !o.Dog.IsEmpty():
		t.Fatal("the hidden dog is visible")
	case seat != d.taker && !o.Discard.IsEmpty():
		t.Fatal("the discard is visible")
	case seat != d.partner && !d.calledSeen && o.Partner != -1:
		t.Fatal("the partner is visible")
	case o.Partner != -1 && o.Partner != d.partner, o.IAmPartner && seat != d.partner:
		t.Fatal("wrong partner")
	case o.TakerAlone && (d.taker < 0 || d.partner != -1):
		t.Fatal("wrong TakerAlone")
	case o.TakerAlone && d.Players() == 5 && !d.calledSeen && seat != d.taker:
		t.Fatal("only the taker may know it already")
	case d.turn != seat && (len(o.LegalBids)+len(o.Callable)+o.LegalCards.Len()+o.DiscardChoices.Len()+
		len(o.AvailablePoignees)+o.DiscardCount+o.TrumpsToDiscard > 0):
		t.Fatal("choices offered out of turn")
	case d.turn == seat && d.phase == Playing && o.LegalCards != SetOf(d.LegalCards()...):
		t.Fatal("wrong legal cards")
	}
}

func TestObservationIsACopy(t *testing.T) {
	d := fivePlayers(t)
	if o := d.Observe(0); o.LeadBan() != cards("H14")[0] || d.LegalCards() == nil {
		t.Error("the called suit is banned in the first trick")
	}
	playTrick(t, d, "C14 C1 EX C4 C11")
	wantCode(t, d.Play(0, cards("T21")[0], ""), "")
	o := d.Observe(1)
	if o.LeadBan() != NoCard {
		t.Error("no more ban in the second trick")
	}
	o.Tricks[0].Plays[0].Card, o.Trick.Plays[0].Card, o.Bids[0].Bid, o.Counts[0] = 0, 0, Pass, 99
	o.Hand.Add(TwentyOne)
	d.poignees = []ShownPoignee{{Seat: 0, Level: SimplePoignee, Cards: cards("T5")}}
	d.Observe(1).Poignees[0].Cards[0] = NoCard
	if d.tricks[0].Plays[0].Card == 0 || d.trick.Plays[0].Card == 0 || d.bids[0].Bid == Pass || d.hands[1].Has(TwentyOne) ||
		d.poignees[0].Cards[0] == NoCard {
		t.Error("an observation gives access to the deal")
	}
}

func TestTakerKnowsTheyAreAlone(t *testing.T) {
	for _, tt := range []struct {
		card          string
		bid           Bid
		taker, others bool
	}{
		{"S14", Garde, true, false},      // own king
		{"D14", Garde, true, true},       // king seen in the dog
		{"D14", GardeSans, false, false}, // king in the hidden dog: nobody knows
		{"H14", Garde, false, false},     // a real partner
	} {
		d := dealWith(t, 5, 4, "D14 S2 S3", "S14 T5 T6", "T1 T2", "H14 T3 T4", "C14 T7 T8")
		taking(t, d, tt.bid)
		wantCode(t, d.Call(0, cards(tt.card)[0]), "")
		taker, other := d.Observe(0), d.Observe(1)
		if taker.TakerAlone != tt.taker || other.TakerAlone != tt.others || taker.Partner != -1 {
			t.Errorf("%s %v: taker %v, others %v", tt.card, tt.bid, taker.TakerAlone, other.TakerAlone)
		}
	}
}

func TestVisiblePoints(t *testing.T) {
	d := fivePlayers(t) // discard S1 S2 S3
	playTrick(t, d, "C14 C1 EX C4 C11")
	playTrick(t, d, "H1 H4 H14 H7 H9") // the partner shows up and wins 13 half-points
	// Taker: discard 3 + king 9 + 1 + 1 + jack 3 + the Excuse of the partner 9.
	o := d.Observe(0)
	if a, def, bouts := o.VisiblePoints(); a != 26+13 || def != 0 || bouts != set("EX") {
		t.Errorf("taker sees %d-%d %v", a, def, bouts.Cards())
	}
	// A defender does not see the discard.
	o = d.Observe(1)
	if a, def, _ := o.VisiblePoints(); a != 23+13 || def != 0 {
		t.Errorf("defender sees %d-%d", a, def)
	}
	d = fivePlayers(t)
	playTrick(t, d, "C14 C1 EX C4 C11")
	// While the partner is secret, their Excuse seems to go to the defence.
	o = d.Observe(1)
	if a, def, bouts := o.VisiblePoints(); a != 23-8 || def != 8 || !bouts.IsEmpty() {
		t.Errorf("defender sees %d-%d %v", a, def, bouts.Cards())
	}
}
