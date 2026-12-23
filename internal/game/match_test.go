package game

import (
	"encoding/json"
	"reflect"
	"slices"
	"testing"

	"tarot/internal/tarot"
)

func dump(v any) string {
	b, err := json.Marshal(v)
	if err != nil {
		panic(err)
	}
	return string(b)
}

// clone saves a match to JSON and restores it, as quitting and resuming does.
func clone(t *testing.T, m *Match) *Match {
	t.Helper()
	var s savedMatch
	if err := json.Unmarshal([]byte(dump(m.saved())), &s); err != nil {
		t.Fatal(err)
	}
	c, err := restore(s)
	if err != nil {
		t.Fatal(err)
	}
	wild(c)
	return c
}

// playMatch plays a whole match with the scripted human, checking the view at
// every step. With resume, every step is also done on a freshly restored copy,
// which must give exactly the same answer.
func playMatch(t *testing.T, cfg Config, resume bool, seen map[string]int) *Match {
	t.Helper()
	m, events := NewMatch(cfg)
	wild(m)
	rng := tarot.NewRand(cfg.Seed * 31)
	for steps := 0; !m.Over(); steps++ {
		if steps > 5000 {
			t.Fatalf("seed %d: the match does not end (%s)", cfg.Seed, dump(m.View()))
		}
		v := m.View()
		checkNoLeak(t, m, v, events)
		checkOudlers(t, v)
		act := script(rng, v)
		var copyOf *Match
		if resume {
			copyOf = clone(t, m)
			if a, b := dump(copyOf.View()), dump(v); a != b {
				t.Fatalf("resumed view differs:\n%s\n%s", a, b)
			}
		}
		version := m.version
		var f any
		var err error
		events, f, err = act(m)
		if err != nil {
			t.Fatalf("seed %d, awaiting %s: %v", cfg.Seed, v.Awaiting, err)
		}
		if m.version != version+1 {
			t.Fatalf("version did not grow")
		}
		for _, e := range events {
			seen[e.Type]++
		}
		if resume {
			e2, f2, err := act(copyOf)
			if err != nil || dump(e2) != dump(events) || dump(f2) != dump(f) || dump(copyOf.saved()) != dump(m.saved()) {
				t.Fatalf("seed %d: resumed match diverges at step %d: %v", cfg.Seed, steps, err)
			}
		}
	}
	checkNoLeak(t, m, m.View(), events)
	checkFinal(t, m, cfg)
	return m
}

// checkOudlers verifies the count of oudlers shown with the contract.
func checkOudlers(t *testing.T, v View) {
	t.Helper()
	c := v.Contract
	if c == nil {
		return
	}
	won, lost := tarot.SetOf(c.Won...), tarot.SetOf(c.Lost...)
	if c.Target != tarot.Target(won.Len()) || !won.Intersect(lost).IsEmpty() {
		t.Fatalf("oudlers of the contract: %s", dump(c))
	}
	// A dog that stays hidden may hold an oudler: it is only counted in the result.
	if v.Result != nil && !tarot.SetOf(v.Result.Oudlers...).Contains(won) {
		t.Fatalf("oudlers %s, the result says %s", dump(c), dump(v.Result.Oudlers))
	}
	if v.Result != nil && won.Union(lost).Union(tarot.SetOf(v.Result.Dog...)).Intersect(tarot.SetOf(tarot.Petit, tarot.TwentyOne, tarot.Excuse)).Len() != 3 {
		t.Fatalf("an oudler is missing: %s", dump(v))
	}
}

// checkFinal verifies the scores of a finished match.
func checkFinal(t *testing.T, m *Match, cfg Config) {
	t.Helper()
	v := m.View()
	if v.Phase != phaseMatchOver || v.Awaiting != AwaitGameOver || len(v.HistoryList) != cfg.Deals {
		t.Fatalf("bad end: %s %s %d deals", v.Phase, v.Awaiting, len(v.HistoryList))
	}
	totals := make([]int, cfg.Players)
	for i, h := range v.HistoryList {
		sum := 0
		for s, score := range h.Scores {
			totals[s] += score
			sum += score
		}
		if sum != 0 || h.Deal != i+1 {
			t.Fatalf("history %+v", h)
		}
	}
	for s, seat := range v.Seats {
		if seat.Score != totals[s] {
			t.Fatalf("seat %d score %d, history says %d", s, seat.Score, totals[s])
		}
	}
	r := m.ranking()
	if !slices.IsSortedFunc(r, func(a, b int) int { return totals[b] - totals[a] }) {
		t.Fatalf("ranking %v for %v", r, totals)
	}
}

func TestManyMatches(t *testing.T) {
	n := 1200
	if testing.Short() {
		n = 60
	}
	for _, players := range []int{3, 4, 5} {
		seen := map[string]int{}
		for i := range n {
			cfg := Config{Players: players, Level: 1 + i%4, Deals: 1 + i%3, Coach: i%2 == 0,
				Seed: uint64(i*10 + players)}
			playMatch(t, cfg, i%25 == 0, seen)
		}
		t.Logf("%d players, events: %v", players, seen)
		for _, kind := range []string{evDeal, evAllPass, evContract, evDogReveal, evDogTaken,
			evDiscardDone, evPlay, evTrickWon, evExcuseKept, evPetitCaptured, evDealScored, evMatchOver} {
			if seen[kind] == 0 && !testing.Short() {
				t.Errorf("%d players: no %s event", players, kind)
			}
		}
		if players == 5 && !testing.Short() && (seen[evCall] == 0 || seen[evPartnerRevealed] == 0) {
			t.Error("no call or partnerRevealed with 5 players")
		}
	}
}

func TestSeedReproducible(t *testing.T) {
	for seed := range uint64(20) {
		cfg := Config{Players: 3 + int(seed%3), Level: 2, Deals: 2, Seed: seed + 1}
		a := playMatch(t, cfg, false, map[string]int{})
		b := playMatch(t, cfg, false, map[string]int{})
		a.id, b.id = "", ""
		if !reflect.DeepEqual(dump(a.saved()), dump(b.saved())) {
			t.Fatalf("seed %d is not reproducible", seed+1)
		}
	}
}

func TestRandomSeedAndCast(t *testing.T) {
	a, events := NewMatch(Config{Players: 5, Level: 2})
	b, _ := NewMatch(Config{Players: 5, Level: 2})
	if a.seed == b.seed || a.seed == 0 || a.id == b.id || events[0].Type != evGameStart {
		t.Fatalf("seeds %d %d", a.seed, b.seed)
	}
	v := a.View()
	names := map[string]bool{}
	for _, s := range v.Seats[1:] {
		names[s.Character] = true
		if s.Name != s.Character || !slices.Contains(cast, s.Character) {
			t.Fatalf("seat %+v", s)
		}
	}
	if len(names) != 4 || v.Phase != phaseNone || v.Awaiting != AwaitNone || v.DealNumber != 0 {
		t.Fatalf("new match view %s", dump(v))
	}
	if d := dump(v); hasNilList(d) {
		t.Fatalf("nil list in view: %s", d)
	}
}

// hasNilList looks for a list that was left nil.
func hasNilList(s string) bool {
	var v map[string]any
	_ = json.Unmarshal([]byte(s), &v)
	for _, k := range []string{"seats", "hand", "legalCards", "legalBids", "callable", "poignees", "history"} {
		if v[k] == nil {
			return true
		}
	}
	return false
}
