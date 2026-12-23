package main

import (
	"runtime"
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

func TestLanguage(t *testing.T) {
	for in, want := range map[string]string{
		"fr_FR.UTF-8": "fr", "de-CH": "de", "es": "es", "en_GB": "en", "C": "", "": "", "it_IT": "",
	} {
		if got := languageOf(in); got != want {
			t.Errorf("%q: %s, want %s", in, got, want)
		}
	}
	// An English Windows with the regional format of Luxembourg, then an Italian one.
	for want, list := range map[string][]string{
		"en": {"en-GB", "fr-LU"}, "de": {"it-IT", "de-DE", "fr-FR"}, "es": {"", "es-MX"},
	} {
		if got := firstLanguage(list); got != want {
			t.Errorf("%v: %s, want %s", list, got, want)
		}
	}
	if got := firstLanguage(nil); got != "en" {
		t.Errorf("no language: %s", got)
	}
	t.Setenv("LC_ALL", "")
	t.Setenv("LC_MESSAGES", "")
	t.Setenv("LANG", "fr_LU.UTF-8")
	if got := systemLocale(); got != "fr" && runtime.GOOS != "windows" {
		t.Errorf("systemLocale %s", got)
	}
}

// TestWindowFits checks the usual screens, in logical pixels: the whole window must
// show above a taskbar of 48 pixels.
func TestWindowFits(t *testing.T) {
	for _, screen := range [][2]int{{2560, 1440}, {1920, 1080}, {1536, 864}, {1366, 768}, {1280, 720}, {1097, 617}, {960, 540}} {
		w, h := fitting(screen[0], screen[1])
		if w > screen[0] || h > screen[1]-48 || w > windowWidth || h > windowHeight {
			t.Errorf("%v: %dx%d", screen, w, h)
		}
	}
	if w, h := fitting(1920, 1080); w != windowWidth || h != windowHeight {
		t.Errorf("full HD: %dx%d", w, h)
	}
}
