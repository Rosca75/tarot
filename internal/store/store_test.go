package store

import (
	"math"
	"os"
	"path/filepath"
	"reflect"
	"strings"
	"testing"
)

func TestDirectory(t *testing.T) {
	t.Setenv(EnvDir, "/somewhere")
	if New("").Dir() != "/somewhere" || New("/x").Dir() != "/x" {
		t.Fatal("wrong directory")
	}
}

func TestSettings(t *testing.T) {
	s := New(filepath.Join(t.TempDir(), "sub"))
	if !reflect.DeepEqual(s.Settings(), DefaultSettings()) {
		t.Fatal("first launch must give the defaults")
	}
	got, err := s.SaveSettings(Settings{
		Language: "it", Volume: 7, Speed: "warp", TableTheme: "x", FourColours: true,
		PlayerName:  "  Zoé\n\t" + strings.Repeat("é", 50),
		LessonsDone: []string{"a", "a", "", strings.Repeat("z", 99), "b"},
		LastConfig:  &Config{Players: 8, Level: 9, Deals: 1 << 30},
	})
	if err != nil {
		t.Fatal(err)
	}
	if got.Language != "" || got.Volume != 1 || got.Speed != "normal" || got.TableTheme != "jardin" ||
		len([]rune(got.PlayerName)) != maxNameRunes || !reflect.DeepEqual(got.LessonsDone, []string{"a", "b"}) ||
		*got.LastConfig != (Config{Players: 4, Level: 2, Deals: maxDeals}) {
		t.Fatalf("not sanitised: %+v", got)
	}
	if !reflect.DeepEqual(New(s.Dir()).Settings(), got) {
		t.Fatalf("read back %+v", s.Settings())
	}
	if v := (Settings{Volume: math.NaN()}).Sanitise().Volume; v != 0.7 {
		t.Fatal("NaN volume", v)
	}
	os.WriteFile(filepath.Join(s.Dir(), "settings.json"), []byte(`{"language":"de"}`), 0o600)
	if v := New(s.Dir()).Settings(); v.Language != "de" || !v.Sound || v.Volume != 0.7 {
		t.Fatalf("partial file: %+v", v)
	}
	if left, _ := filepath.Glob(filepath.Join(s.Dir(), "*.tmp")); len(left) > 0 {
		t.Fatal("temporary files left", left)
	}
}

func TestDamagedFiles(t *testing.T) {
	for _, content := range []string{"", "{", `"text"`, `{"version":99}`, "\x00\x00"} {
		s := New(t.TempDir())
		for _, name := range []string{"settings.json", "stats.json", "save.json"} {
			os.WriteFile(filepath.Join(s.Dir(), name), []byte(content), 0o600)
		}
		if !reflect.DeepEqual(s.Settings(), DefaultSettings()) && content != `{"version":99}` {
			t.Fatalf("settings from %q", content)
		}
		if !reflect.DeepEqual(s.Stats(), NewStats()) {
			t.Fatalf("stats from %q", content)
		}
		if _, err := os.Stat(filepath.Join(s.Dir(), "stats.json.bad")); err != nil {
			t.Fatalf("stats %q not set aside", content)
		}
		if err := s.DeleteGame(); err != nil {
			t.Fatal(err)
		}
		if err := s.DeleteGame(); err != nil { // nothing left to delete
			t.Fatal(err)
		}
	}
}

func TestStats(t *testing.T) {
	s := New(t.TempDir())
	st := s.Stats()
	st.AddDeal(5, 4, DealRecord{Role: RoleTaker, Bid: "garde", Made: true, Score: 90, SlamMade: true, Poignee: "double"})
	st.AddDeal(3, 1, DealRecord{Role: RoleDefence, Made: false, Score: 30, PetitAuBout: true})
	st.AddDeal(5, 4, DealRecord{Role: RolePartner, Made: false, Score: -40})
	st.AddMatch(3, 1, true)
	want := StatLine{
		Deals: 3, DealsWon: 2, Matches: 1, MatchesWon: 1,
		Contracts: Contracts{Garde: Tally{1, 1}}, Partner: Tally{1, 0}, Defence: Tally{1, 1},
		TotalScore: 80, BestDealScore: 90, Slams: Slams{Made: 1}, PetitAuBout: 1,
		Poignees: Poignees{Double: 1}, Streak: Streak{Current: 0, Best: 2},
	}
	if st.Totals != want {
		t.Fatalf("totals %+v", st.Totals)
	}
	if len(st.Tables) != 2 || st.Tables[0].Players != 3 || st.Tables[1].Deals != 2 {
		t.Fatalf("tables %+v", st.Tables)
	}
	if err := s.ChangeStats(func(v *Stats) { *v = st }); err != nil {
		t.Fatal(err)
	}
	if again := New(s.Dir()).Stats(); !reflect.DeepEqual(again, st) || !reflect.DeepEqual(s.Stats(), st) {
		t.Fatalf("read back %+v", again)
	}
}
