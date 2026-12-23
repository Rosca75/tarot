//go:build !devserver

// =============================================================================
// main.go — Wails v2 entry point for the Tarot desktop application
// =============================================================================
//
// Wails v2 creates a native desktop window powered by the system WebView
// (WebView2 on Windows, WebKit on macOS/Linux). The Go backend exposes
// methods directly to JavaScript — no HTTP server, no network ports.
//
// HOW WAILS WORKS:
//   1. wails.Run() creates the native window and loads index.html from the
//      embedded filesystem.
//   2. The Wails runtime is automatically injected into the page. This makes
//      all public methods on *App available as window.go.main.App.MethodName().
//   3. JS calls Go methods asynchronously (they return Promises).
//   4. Go structs are automatically serialised to/from JavaScript objects.
//
// BUILD COMMANDS (run from the directory holding wails.json):
//   wails build          — Production binary for the current OS
//   wails dev            — Development mode with live reload
//   go build ./...       — Verify Go compilation only (no Wails window)
//
// On Ubuntu 24.04+ append -tags webkit2_41 to the wails commands: Wails links
// webkit2gtk-4.0 by default and those releases ship only 4.1.
// =============================================================================

package main

import (
	"context"
	"embed"
	"io/fs"
	"log"

	"github.com/wailsapp/wails/v2"
	"github.com/wailsapp/wails/v2/pkg/options"
	"github.com/wailsapp/wails/v2/pkg/options/assetserver"
	"github.com/wailsapp/wails/v2/pkg/options/linux"
	"github.com/wailsapp/wails/v2/pkg/options/windows"
	wailsRuntime "github.com/wailsapp/wails/v2/pkg/runtime"
)

// assets embeds the entire static/ directory into the compiled binary.
// "all:" includes hidden files and empty directories (needed for Wails).
//
//go:embed all:static
var assets embed.FS

// icon is the window and taskbar icon on Linux. On Windows the icon comes from
// build/windows/icon.ico, which "wails build" links into the executable.
//
//go:embed build/appicon.png
var icon []byte

// instanceID names the lock that keeps a single copy of the game running: two
// copies would overwrite each other's saved game and statistics.
const instanceID = "com.github.rosca75.tarot"

// main is the entry point. It creates the Wails application window and
// registers the App struct so its methods are callable from JavaScript.
func main() {
	// Create the App instance. All public methods on *App will be exposed
	// to the JS frontend as window.go.main.App.MethodName().
	app := NewApp("")

	// wails.Run() creates the window and starts the application event loop.
	// This function blocks until the window is closed.
	err := wails.Run(&options.App{
		Title:     "Tarot",
		Width:     windowWidth,
		Height:    windowHeight,
		MinWidth:  minWindowWidth,
		MinHeight: minWindowHeight,

		// The window is painted with the night blue of the design (--night,
		// #1B2A4A) until the page has loaded, to avoid a white flash.
		BackgroundColour: options.NewRGB(0x1B, 0x2A, 0x4A),

		// AssetServer serves the embedded frontend files (HTML, CSS, JS).
		// After sub-FS stripping, static/index.html is served as the root page,
		// static/css/base.css is at /css/base.css, etc.
		AssetServer: &assetserver.Options{
			Assets: frontend(),
		},

		// OnStartup is called after the window is created but before the page loads.
		// We pass the Wails context to the App so it can call runtime APIs.
		OnStartup: func(ctx context.Context) {
			app.startup(ctx)
			fitWindow(ctx)
		},

		// Starting the game a second time brings the running window forward.
		SingleInstanceLock: &options.SingleInstanceLock{
			UniqueId:               instanceID,
			OnSecondInstanceLaunch: app.showWindow,
		},

		Linux:   linuxOptions(),
		Windows: windowsOptions(),

		// Bind registers *App so all its public methods appear as
		// window.go.main.App.* in the JavaScript frontend.
		Bind: []interface{}{app},
	})

	if err != nil {
		log.Fatalf("Error starting application: %v", err)
	}
}

// frontend returns the embedded files with the "static/" prefix removed:
// without this they would be served at /static/css/... instead of /css/...,
// and Wails looks for index.html at the root.
func frontend() fs.FS {
	sub, err := fs.Sub(assets, "static")
	if err != nil {
		log.Fatalf("Failed to create sub-filesystem: %v", err)
	}
	return sub
}

// windowsOptions switches zooming off: Ctrl+wheel or a pinch on the touchpad would
// rescale the whole table, and no shortcut could undo it since Wails disables Ctrl+0.
func windowsOptions() *windows.Options {
	return &windows.Options{IsZoomControlEnabled: false, DisablePinchZoom: true}
}

// linuxOptions sets what only the Linux window needs.
func linuxOptions() *linux.Options {
	return &linux.Options{
		Icon:        icon,
		ProgramName: "tarot",
		// "Never" is what Wails itself uses when no Linux options are given:
		// GPU compositing in WebKitGTK crashes or shows a blank window with
		// some drivers (wails issue 2977). The zero value would be "Always".
		WebviewGpuPolicy: linux.WebviewGpuPolicyNever,
	}
}

// showWindow restores the window when the game is launched again.
func (a *App) showWindow(options.SecondInstanceData) {
	if a.ctx == nil { // the first window is not ready yet
		return
	}
	wailsRuntime.WindowUnminimise(a.ctx)
	wailsRuntime.Show(a.ctx)
}
