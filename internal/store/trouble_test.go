package store

import (
	"os"
	"path/filepath"
	"testing"
)

// block replaces a file by a folder that is not empty: like a file locked by
// another program, it can be neither read nor replaced, even for the root user.
// The function returned puts the file back.
func block(t *testing.T, dir, name string) (release func()) {
	t.Helper()
	path := filepath.Join(dir, name)
	aside := path + ".aside"
	os.Rename(path, aside) // may not exist
	if err := os.MkdirAll(filepath.Join(path, "x"), 0o700); err != nil {
		t.Fatal(err)
	}
	return func() {
		os.RemoveAll(path)
		os.Rename(aside, path)
	}
}

// played counts one deal.
func played(v *Stats) { v.AddDeal(4, 1, DealRecord{Role: RoleDefence, Score: 30}) }

// TestStatsSurviveAReadError: statistics that cannot be read for a while are
// never replaced by empty ones, and the deals played meanwhile are not lost.
func TestStatsSurviveAReadError(t *testing.T) {
	dir := t.TempDir()
	for range 200 {
		New(dir).ChangeStats(played)
	}
	release := block(t, dir, "stats.json")
	s := New(dir)
	if s.ChangeStats(played) == nil || s.Healthy() {
		t.Fatal("the file could not be read: this must be known")
	}
	if n := s.Stats().Totals.Deals; n != 1 {
		t.Fatalf("%d deals shown meanwhile", n)
	}
	s.ChangeStats(played)
	release()
	if err := s.FlushStats(); err != nil || !s.Healthy() {
		t.Fatal(err, s.failing)
	}
	if n := New(dir).Stats().Totals.Deals; n != 202 || s.Stats().Totals.Deals != 202 {
		t.Fatalf("%d deals instead of 202", n)
	}
}

// TestStatsSurviveAWriteError: a deal that could not be written goes with the next.
func TestStatsSurviveAWriteError(t *testing.T) {
	dir := t.TempDir()
	s := New(dir)
	s.ChangeStats(played)
	release := block(t, dir, "stats.json")
	if s.ChangeStats(played) == nil || s.Healthy() {
		t.Fatal("a failure was not reported")
	}
	release()
	s.ChangeStats(played)
	if n := New(dir).Stats().Totals.Deals; n != 3 || !s.Healthy() {
		t.Fatalf("%d deals instead of 3", n)
	}
	if err := s.ResetStats(); err != nil || New(dir).Stats().Totals.Deals != 0 || s.Stats().Totals.Deals != 0 {
		t.Fatal("reset", err)
	}
}

// TestSettingsSurviveAReadError: the usual settings come back with the file.
func TestSettingsSurviveAReadError(t *testing.T) {
	dir := t.TempDir()
	New(dir).SaveSettings(Settings{Language: "de", PlayerName: "Zoe", LessonsDone: []string{"a", "b"}})
	release := block(t, dir, "settings.json")
	s := New(dir)
	if s.Settings().Language != "" {
		t.Fatal("read a folder")
	}
	release()
	v := s.Settings()
	v.LastConfig = &Config{Players: 5, Level: 1}
	v.LessonsDone[0] = "z" // a copy: what is in memory must not change
	if kept := s.Settings(); kept.LessonsDone[0] != "a" || kept.LastConfig != nil {
		t.Fatalf("the settings in memory were changed: %+v", kept)
	}
	if v.PlayerName != "Zoe" || len(v.LessonsDone) != 2 {
		t.Fatalf("settings lost: %+v", v)
	}
	// Overwriting settings that were never read keeps a copy.
	release = block(t, dir, "settings.json")
	if _, err := New(dir).SaveSettings(DefaultSettings()); err != nil {
		t.Fatal(err)
	}
	if _, err := os.Stat(filepath.Join(dir, "settings.json.bad")); err != nil {
		t.Fatal("no copy of the unread settings")
	}
	release()
}

// TestDeleteGameInALockedFolder: a save that cannot be removed is emptied.
func TestDeleteGameInALockedFolder(t *testing.T) {
	if os.Getuid() == 0 {
		t.Skip("the root user can always remove files")
	}
	dir := t.TempDir()
	s := New(dir)
	if err := s.SaveGame(map[string]int{"a": 1}); err != nil {
		t.Fatal(err)
	}
	os.Chmod(dir, 0o500)
	defer os.Chmod(dir, 0o700)
	if err := s.DeleteGame(); err != nil {
		t.Fatal(err)
	}
	if New(dir).LoadGame(&map[string]int{}) {
		t.Fatal("the game is still there")
	}
}
