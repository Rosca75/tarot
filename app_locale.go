package main

import "strings"

// languageOf turns a locale name ("fr_FR.UTF-8", "de-CH") into one of the four
// languages of the game; English for any other.
func languageOf(locale string) string {
	code := strings.ToLower(locale)
	if i := strings.IndexAny(code, "_-.@:"); i >= 0 {
		code = code[:i]
	}
	switch code {
	case "fr", "de", "es":
		return code
	}
	return "en"
}

// systemLocale guesses the language of the operating system.
func systemLocale() string { return languageOf(osLocale()) }
