// =============================================================================
// app.go — Wails App struct with all methods exposed to the JS frontend.
// =============================================================================
//
// Every public method on *App is callable from JavaScript via:
//   await window.go.main.App.MethodName(args...)
//
// Wails automatically:
//   - Converts JS objects → Go structs (using json: struct tags)
//   - Returns Go structs → JS objects (same serialisation)
//   - Runs each call in its own goroutine on the Go side
//
// Because calls run concurrently, every method takes the mutex. There is no
// game logic here: each method hands over to internal/game. A broken rule is
// not a Go error: it comes back as Update.error, so the Promise never rejects.
// =============================================================================

package main

import (
	"context"
	"sync"

	wailsRuntime "github.com/wailsapp/wails/v2/pkg/runtime"

	"tarot/internal/coach"
	"tarot/internal/game"
	"tarot/internal/store"
	"tarot/internal/tarot"
)

// version is the application version, shown in the interface.
const version = "1.0.0"

// App is the Wails application struct. All exported methods on *App are
// exposed to the frontend JavaScript as window.go.main.App.MethodName().
type App struct {
	ctx     context.Context // Wails context; available after startup().
	mu      sync.Mutex      // protects session
	session *game.Session
}

// BootInfo is what the frontend needs to start.
type BootInfo struct {
	Version  string         `json:"version"`
	Settings store.Settings `json:"settings"`
	Stats    store.Stats    `json:"stats"`
	HasSave  bool           `json:"hasSave"`
	Locale   string         `json:"locale"` // fr, en, de or es, guessed from the system
	// StorageOK is false when something could not be read or saved (see Update.unsaved).
	StorageOK bool `json:"storageOk"`
}

// NewApp creates the App with its data in dataDir ("" for the default place).
// Called from main.go and devserver.go.
func NewApp(dataDir string) *App {
	return &App{session: game.NewSession(store.New(dataDir))}
}

// startup is invoked by Wails after the window is created.
// The ctx allows calling Wails runtime APIs.
func (a *App) startup(ctx context.Context) {
	a.ctx = ctx
}

// locked takes the mutex and returns the function that releases it:
// "defer a.locked()()" covers a whole method.
func (a *App) locked() func() {
	a.mu.Lock()
	return a.mu.Unlock
}

// Bootstrap returns everything needed to draw the first screen.
func (a *App) Bootstrap() BootInfo {
	defer a.locked()()
	info := BootInfo{
		Version: version, Settings: a.session.Settings(), Stats: a.session.Stats(),
		HasSave: a.session.HasSave(), Locale: systemLocale(),
	}
	info.StorageOK = a.session.StorageOK() // once everything has been read
	return info
}

// SaveSettings stores the settings and returns them, sanitised.
func (a *App) SaveSettings(settings store.Settings) store.Settings {
	defer a.locked()()
	return a.session.SaveSettings(settings)
}

// NewGame starts a match. No card is dealt before the first Advance.
func (a *App) NewGame(config game.Config) game.Update {
	defer a.locked()()
	return a.session.NewGame(config)
}

// ResumeGame reopens the saved match.
func (a *App) ResumeGame() game.Update {
	defer a.locked()()
	return a.session.Resume()
}

// GetView returns the current view.
func (a *App) GetView() game.View {
	defer a.locked()()
	return a.session.View()
}

// Advance performs one step that needs no decision from the human.
func (a *App) Advance() game.Update {
	defer a.locked()()
	return a.session.Advance()
}

// Bid is the human's bid: "pass", "petite", "garde", "gardeSans", "gardeContre".
func (a *App) Bid(bid string) game.Update {
	defer a.locked()()
	return a.session.Bid(bid)
}

// Call names the partner's card (five players).
func (a *App) Call(card tarot.Card) game.Update {
	defer a.locked()()
	return a.session.Call(card)
}

// Discard puts cards aside after taking the dog.
func (a *App) Discard(cards []tarot.Card, chelem bool) game.Update {
	defer a.locked()()
	return a.session.Discard(cards, chelem)
}

// Announce says whether the taker announces a slam (Garde sans or contre).
func (a *App) Announce(chelem bool) game.Update {
	defer a.locked()()
	return a.session.Announce(chelem)
}

// Play plays a card, with a handful ("simple", "double", "triple") or "".
func (a *App) Play(card tarot.Card, poignee string) game.Update {
	defer a.locked()()
	return a.session.Play(card, poignee)
}

// NextDeal deals again after a scored deal.
func (a *App) NextDeal() game.Update {
	defer a.locked()()
	return a.session.NextDeal()
}

// AbandonGame drops the current match and deletes its save.
func (a *App) AbandonGame() bool {
	defer a.locked()()
	return a.session.Abandon()
}

// Hint asks the coach for advice.
func (a *App) Hint() coach.Hint {
	defer a.locked()()
	return a.session.Hint()
}

// ResetStats empties the statistics and returns them.
func (a *App) ResetStats() store.Stats {
	defer a.locked()()
	return a.session.ResetStats()
}

// Quit closes the window. Under the devserver there is none, so it does nothing.
func (a *App) Quit() {
	if a.ctx != nil {
		wailsRuntime.Quit(a.ctx)
	}
}
