package game

import (
	"os"
	"path/filepath"
	"testing"

	"tarot/internal/store"
	"tarot/internal/tarot"
)

func newSession(dir string) *Session {
	s := NewSession(store.New(dir))
	s.prepare = wild
	return s
}

// TestSessionResumeAndStats plays matches, restarting the application (a new
// session on the same directory) before every step.
func TestSessionResumeAndStats(t *testing.T) {
	dir := t.TempDir()
	saveFile := filepath.Join(dir, "save.json")
	deals, won := 0, 0
	for i := range 6 {
		cfg := Config{Players: 3 + i%3, Level: 3, Deals: 2, Coach: i == 5, Seed: uint64(100 + i)}
		u := newSession(dir).NewGame(cfg)
		rng := tarot.NewRand(uint64(i))
		for u.View.Awaiting != AwaitGameOver {
			s := newSession(dir)
			if !s.HasSave() || dump(s.View()) != dump(u.View) {
				t.Fatalf("the resumed view differs")
			}
			u = s.step(script(rng, u.View))
			if u.Error != "" {
				t.Fatal(u.Error)
			}
			if u.View.Awaiting == AwaitGameOver && !cfg.Coach {
				deals += cfg.Deals
				if s.match.humanWon() {
					won++
				}
			}
		}
		if _, err := os.Stat(saveFile); !os.IsNotExist(err) || newSession(dir).HasSave() {
			t.Fatalf("the save remains after the match")
		}
	}
	st := store.New(dir).Stats()
	if st.Totals.Deals != deals || st.Totals.Matches != 5 || st.Totals.MatchesWon != won || len(st.Tables) != 3 {
		t.Fatalf("stats %s (want %d deals, %d won)", dump(st), deals, won)
	}
	c := st.Totals.Contracts
	roles := c.Petite.Taken + c.Garde.Taken + c.GardeSans.Taken + c.GardeContre.Taken +
		st.Totals.Partner.Taken + st.Totals.Defence.Taken
	if roles != deals {
		t.Fatalf("%d roles for %d deals", roles, deals)
	}
	if s := newSession(dir); s.ResetStats().Totals.Deals != 0 || s.Stats().Totals.Deals != 0 {
		t.Fatal("reset failed")
	}
}

func TestSessionEndlessAbandonAndErrors(t *testing.T) {
	dir := t.TempDir()
	s := newSession(dir)
	if u := s.Advance(); u.Error != tarot.ErrWrongPhase || u.View.GameID != "" || u.Events == nil {
		t.Fatalf("no game: %+v", u)
	}
	if s.Resume().Error == "" || s.Hint().Kind != AwaitNone {
		t.Fatal("resume or hint without a game")
	}
	u := s.NewGame(Config{Players: 9, Level: 0, Deals: -1, Seed: 5})
	if u.View.Config != (Config{Players: 4, Level: 2}) {
		t.Fatalf("config %+v", u.View.Config)
	}
	if last := s.Settings().LastConfig; last == nil || *last != u.View.Config {
		t.Fatalf("lastConfig %+v", last)
	}
	if s.Bid("nonsense").Error != tarot.ErrWrongPhase || s.Play(tarot.NoCard, "").Error == "" {
		t.Fatal("bad arguments accepted")
	}
	rng := tarot.NewRand(3)
	for len(u.View.HistoryList) < 3 {
		u = s.step(script(rng, u.View))
	}
	if !s.Abandon() || s.HasSave() || newSession(dir).HasSave() {
		t.Fatal("abandon did not delete the save")
	}
	if st := s.Stats(); st.Totals.Matches != 1 || st.Totals.Deals != 3 {
		t.Fatalf("endless match not counted: %s", dump(st))
	}
}

func TestDamagedSaves(t *testing.T) {
	for _, content := range []string{"", "{", "null", "{}", `{"version":1,"config":{"players":4}}`,
		`{"version":1,"deal":{"version":1,"players":4}}`, `[1,2]`} {
		dir := t.TempDir()
		os.WriteFile(filepath.Join(dir, "save.json"), []byte(content), 0o600)
		s := newSession(dir)
		if s.HasSave() {
			t.Fatalf("accepted %q", content)
		}
		if _, err := os.Stat(filepath.Join(dir, "save.json.bad")); err != nil {
			t.Fatalf("%q not set aside: %v", content, err)
		}
	}
}
