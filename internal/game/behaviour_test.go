package game

import (
	"math/rand/v2"
	"slices"
	"testing"

	"tarot/internal/ai"
	"tarot/internal/coach"
	"tarot/internal/tarot"
)

// rudeAI either panics or answers something illegal.
type rudeAI struct{ panics bool }

func (r rudeAI) fail() {
	if r.panics {
		panic("boom")
	}
}
func (r rudeAI) Bid(tarot.Observation) tarot.Bid   { r.fail(); return tarot.Bid(99) }
func (r rudeAI) Call(tarot.Observation) tarot.Card { r.fail(); return tarot.NoCard }
func (r rudeAI) Announce(tarot.Observation) bool   { r.fail(); return true }
func (r rudeAI) Discard(tarot.Observation) ([]tarot.Card, bool) {
	r.fail()
	return []tarot.Card{tarot.Excuse}, true
}
func (r rudeAI) Play(tarot.Observation) (tarot.Card, tarot.Poignee) {
	r.fail()
	return tarot.NoCard, tarot.TriplePoignee
}

type rudeCoach struct{}

func (rudeCoach) Suggest(tarot.Observation) coach.Hint                  { panic("hint") }
func (rudeCoach) Review(tarot.Observation, coach.Action) coach.Feedback { panic("review") }

func TestBadComputerPlayersAndCoach(t *testing.T) {
	for i := range 60 {
		m, _ := NewMatch(Config{Players: 3 + i%3, Level: 1, Deals: 1, Coach: true, Seed: uint64(i + 1)})
		m.newAI = func(ai.Level, *rand.Rand) ai.Player { return rudeAI{panics: i%2 == 0} }
		m.newCoach = func(*rand.Rand) advisor { return rudeCoach{} }
		rng := tarot.NewRand(uint64(i))
		for steps := 0; !m.Over() && steps < 600; steps++ {
			v := m.View()
			if h := m.Hint(); v.Awaiting != AwaitNone && v.Awaiting != AwaitNextDeal && h.Kind != v.Awaiting {
				t.Fatalf("hint %q while awaiting %s", h.Kind, v.Awaiting)
			}
			_, f, err := script(rng, v)(m)
			if err != nil || f != nil {
				t.Fatalf("awaiting %s: %v %v", v.Awaiting, err, f)
			}
			// Everybody else always passes: the human alone can open a deal, so
			// stop when too many deals went by.
			if m.dealt > 30 {
				break
			}
		}
	}
}

func TestWrongActions(t *testing.T) {
	m, _ := NewMatch(Config{Players: 4, Level: 1, Deals: 1, Seed: 7})
	wild(m)
	code := func(_ []Event, _ *coach.Feedback, err error) string {
		if err == nil {
			return ""
		}
		return errorCode(err)
	}
	seen := map[string]bool{}
	rng := tarot.NewRand(1)
	for !m.Over() {
		v := m.View()
		before := dump(m.saved())
		refused := refusals(t, m, v, code)
		for name, c := range refused {
			if c != tarot.ErrWrongPhase && c != tarot.ErrNotYourTurn && !(name == "poignee" && c == tarot.ErrPoigneeNotAvailable) {
				t.Fatalf("%s while awaiting %s gave %q", name, v.Awaiting, c)
			}
			seen[c] = true
		}
		if dump(m.saved()) != before {
			t.Fatalf("a refused action changed the match")
		}
		if _, _, err := script(rng, v)(m); err != nil {
			t.Fatal(err)
		}
	}
	if !seen[tarot.ErrNotYourTurn] || !seen[tarot.ErrPoigneeNotAvailable] {
		t.Errorf("codes seen: %v", seen)
	}
}

// TestDogAndAnnounce follows the steps around the dog with a human taker.
func TestDogAndAnnounce(t *testing.T) {
	for _, bid := range []tarot.Bid{tarot.Garde, tarot.GardeSans, tarot.GardeContre} {
		for seed := uint64(1); ; seed++ {
			m, _ := NewMatch(Config{Players: 4, Level: 1, Deals: 1, Seed: seed})
			wild(m)
			m.newAI = func(ai.Level, *rand.Rand) ai.Player { return passer{} }
			m.firstDeal = 3 // the human speaks first
			if _, err := m.Advance(); err != nil || m.waitingForCards() {
				continue
			}
			events, _, err := m.Bid(bid)
			for err == nil && m.deal.Taker() < 0 {
				events, err = m.Advance()
			}
			if err != nil {
				t.Fatal(err)
			}
			v := m.View()
			if bid != tarot.Garde {
				want := map[tarot.Bid]string{tarot.GardeSans: "taker", tarot.GardeContre: "defence"}[bid]
				if v.Awaiting != AwaitAnnounce || v.Dog.Location != want || v.Dog.Cards != nil {
					t.Fatalf("%s: %s %+v", bid, v.Awaiting, v.Dog)
				}
				break
			}
			has := func(kind string) bool {
				return slices.ContainsFunc(events, func(e Event) bool { return e.Type == kind })
			}
			if !has(evContract) || !has(evDogReveal) || v.Awaiting != AwaitNone || v.Dog.Location != "table" ||
				len(v.Dog.Cards) != 6 || len(v.Hand) != 18 || v.Seats[0].CardCount != 18 {
				t.Fatalf("dog on the table: %s", dump(v))
			}
			events, err = m.Advance()
			v = m.View()
			if err != nil || !has(evDogTaken) || v.Awaiting != AwaitDiscard || v.Dog.Location != "taker" ||
				len(v.Hand) != 24 || v.Discard.Count != 6 {
				t.Fatalf("dog taken: %v %s", err, dump(v))
			}
			break
		}
	}
}

// passer never bids.
type passer struct{ rudeAI }

func (passer) Bid(tarot.Observation) tarot.Bid { return tarot.Pass }

// TestRealPlayers runs the real AI and coach through complete matches.
func TestRealPlayers(t *testing.T) {
	levels := 4
	if testing.Short() {
		levels = 1
	}
	for level := 1; level <= levels; level++ {
		players := 3 + level%3
		m, _ := NewMatch(Config{Players: players, Level: level, Deals: 1, Coach: true, Seed: uint64(level * 11)})
		rng := tarot.NewRand(uint64(level))
		var events []Event
		for !m.Over() {
			v := m.View()
			checkNoLeak(t, m, v, events)
			m.Hint()
			var err error
			if events, _, err = script(rng, v)(m); err != nil {
				t.Fatalf("level %d: %v", level, err)
			}
			if m.dealt > 40 {
				t.Fatalf("level %d: nobody ever bids", level)
			}
		}
	}
}

// refusals tries everything that must not work at this moment and returns the
// code of each attempt.
func refusals(t *testing.T, m *Match, v View, code func([]Event, *coach.Feedback, error) string) map[string]string {
	t.Helper()
	refused := map[string]string{}
	if v.Awaiting != AwaitBid {
		refused["bid"] = code(m.Bid(tarot.Pass))
	}
	if v.Awaiting != AwaitPlay {
		refused["play"] = code(m.Play(tarot.Excuse, ""))
	}
	if v.Awaiting != AwaitCall {
		refused["call"] = code(m.Call(tarot.Petit))
	}
	if v.Awaiting != AwaitDiscard {
		refused["discard"] = code(m.Discard(nil, false))
	}
	if v.Awaiting != AwaitAnnounce {
		refused["announce"] = code(m.Announce(true))
	}
	if v.Awaiting != AwaitNone {
		_, err := m.Advance()
		refused["advance"] = errorCode(err)
	}
	if v.Awaiting != AwaitNextDeal {
		_, err := m.NextDeal()
		refused["next"] = errorCode(err)
	}
	if v.Awaiting == AwaitPlay {
		bad := tarot.SetOf(v.Hand...).Minus(tarot.SetOf(v.LegalCards...))
		if !bad.IsEmpty() {
			why := code(m.Play(bad.Lowest(), ""))
			if v.Blocked == nil || why == "" || why == tarot.ErrWrongPhase {
				t.Fatalf("blocked card gave %q, reason %v", why, v.Blocked)
			}
		}
		refused["poignee"] = code(m.Play(v.LegalCards[0], "nonsense"))
	}
	return refused
}
