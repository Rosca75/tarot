package main

import "strings"

// languageOf turns a locale name ("fr_FR.UTF-8", "de-CH") into one of the four
// languages of the game, or "" for any other.
func languageOf(locale string) string {
	code := strings.ToLower(locale)
	if i := strings.IndexAny(code, "_-.@:"); i >= 0 {
		code = code[:i]
	}
	switch code {
	case "fr", "en", "de", "es":
		return code
	}
	return ""
}

// firstLanguage returns the first language of the list that the game speaks;
// English if there is none.
func firstLanguage(locales []string) string {
	for _, locale := range locales {
		if language := languageOf(locale); language != "" {
			return language
		}
	}
	return "en"
}

// systemLocale guesses the language of the operating system.
func systemLocale() string { return firstLanguage(osLocales()) }
