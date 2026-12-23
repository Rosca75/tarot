package main

import (
	"sync"
	"testing"

	"tarot/internal/game"
)

// TestConcurrentCalls hammers the App from several goroutines, as Wails may;
// run it with -race.
func TestConcurrentCalls(t *testing.T) {
	app := NewApp(t.TempDir())
	app.NewGame(game.Config{Players: 4, Level: 1, Seed: 1})
	var wg sync.WaitGroup
	for worker := range 8 {
		wg.Add(1)
		go func() {
			defer wg.Done()
			for i := range 60 {
				switch (worker + i) % 8 {
				case 0:
					app.Bid("pass")
				case 1:
					v := app.GetView()
					if len(v.LegalCards) > 0 {
						app.Play(v.LegalCards[0], "")
					}
				case 2:
					app.Bootstrap()
				case 3:
					app.Hint()
				case 4:
					app.SaveSettings(app.Bootstrap().Settings)
				case 5:
					app.NextDeal()
				default:
					app.Advance()
				}
			}
		}()
	}
	wg.Wait()
	app.ResetStats()
	app.Quit() // no window: must do nothing
	if !app.AbandonGame() {
		t.Fatal("abandon failed")
	}
}

func TestLanguageOf(t *testing.T) {
	for in, want := range map[string]string{
		"fr_FR.UTF-8": "fr", "de-CH": "de", "es": "es", "en_GB": "en", "C": "en", "": "en", "it_IT": "en",
	} {
		if got := languageOf(in); got != want {
			t.Errorf("%q: %s, want %s", in, got, want)
		}
	}
	t.Setenv("LC_ALL", "")
	t.Setenv("LC_MESSAGES", "")
	t.Setenv("LANG", "fr_LU.UTF-8")
	if got := systemLocale(); got != "fr" {
		t.Errorf("systemLocale %s", got)
	}
}
