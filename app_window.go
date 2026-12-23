package main

import (
	"context"
	"log"
	"runtime"

	wailsRuntime "github.com/wailsapp/wails/v2/pkg/runtime"
)

// Size of the window, in logical pixels (before the scaling of the display).
const (
	windowWidth, windowHeight       = 1280, 900
	minWindowWidth, minWindowHeight = 900, 600
)

// fitting returns the size of the window on a screen: the usual one if it fits,
// otherwise what the screen can show, with room for the taskbar.
func fitting(screenWidth, screenHeight int) (width, height int) {
	return min(windowWidth, screenWidth*95/100), min(windowHeight, screenHeight*88/100)
}

// fitWindow makes the window smaller when the screen cannot hold it. Wails does
// not check that on Windows: on a laptop of 1920x1080 at 150 % (1280x720 logical
// pixels), the title bar would be above the top of the screen. On Linux the window
// manager takes care of it.
func fitWindow(ctx context.Context) {
	if runtime.GOOS != "windows" {
		return
	}
	screens, err := wailsRuntime.ScreenGetAll(ctx)
	if err != nil {
		log.Printf("[window] screens: %v", err)
	}
	for _, s := range screens {
		if !s.IsCurrent || s.Size.Width <= 0 || s.Size.Height <= 0 {
			continue
		}
		width, height := fitting(s.Size.Width, s.Size.Height)
		if width == windowWidth && height == windowHeight {
			return
		}
		wailsRuntime.WindowSetMinSize(ctx, min(minWindowWidth, width), min(minWindowHeight, height))
		wailsRuntime.WindowSetSize(ctx, width, height)
		wailsRuntime.WindowCenter(ctx)
		return
	}
}
