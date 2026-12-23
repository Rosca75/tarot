package store

import (
	"math"
	"slices"
	"strings"
	"unicode"
)

// Config is how a match is set up.
type Config struct {
	Players int  `json:"players"` // 3, 4 or 5
	Level   int  `json:"level"`   // strength of the computer players, 1 to 4
	Deals   int  `json:"deals"`   // number of deals, 0 = endless
	Coach   bool `json:"coach"`   // learning mode
	// Seed makes a match reproducible; 0 means "draw one".
	Seed uint64 `json:"seed,omitempty"`
}

// Settings are the choices of the player.
type Settings struct {
	Language    string   `json:"language"` // fr, en, de, es, or "" to follow the system
	Sound       bool     `json:"sound"`
	Volume      float64  `json:"volume"` // 0 to 1
	Speed       string   `json:"speed"`  // slow, normal, fast
	FourColours bool     `json:"fourColours"`
	PlayerName  string   `json:"playerName"`
	ConfirmPlay bool     `json:"confirmPlay"`
	TableTheme  string   `json:"tableTheme"` // jardin, zinc, nuit
	LessonsDone []string `json:"lessonsDone"`
	LastConfig  *Config  `json:"lastConfig"`
}

// Limits applied to what comes from the interface or from a file.
const (
	maxNameRunes = 24
	maxLessons   = 100
	maxLessonID  = 64
	maxDeals     = 1000
)

var (
	languages = []string{"fr", "en", "de", "es"}
	speeds    = []string{"slow", "normal", "fast"}
	themes    = []string{"jardin", "zinc", "nuit"}
)

// DefaultSettings are the settings of a first launch.
func DefaultSettings() Settings {
	return Settings{
		Sound: true, Volume: 0.7, Speed: "normal", TableTheme: "jardin", LessonsDone: []string{},
	}
}

// Sanitise returns the config with every value brought back into its range.
func (c Config) Sanitise() Config {
	if c.Players < 3 || c.Players > 5 {
		c.Players = 4
	}
	if c.Level < 1 || c.Level > 4 {
		c.Level = 2
	}
	c.Deals = min(max(c.Deals, 0), maxDeals)
	return c
}

// Sanitise returns the settings with every value brought back into its range.
func (s Settings) Sanitise() Settings {
	def := DefaultSettings()
	if !slices.Contains(languages, s.Language) {
		s.Language = def.Language
	}
	if math.IsNaN(s.Volume) {
		s.Volume = def.Volume
	}
	s.Volume = min(max(s.Volume, 0), 1)
	if !slices.Contains(speeds, s.Speed) {
		s.Speed = def.Speed
	}
	if !slices.Contains(themes, s.TableTheme) {
		s.TableTheme = def.TableTheme
	}
	s.PlayerName = cleanName(s.PlayerName)
	s.LessonsDone = cleanLessons(s.LessonsDone)
	if s.LastConfig != nil {
		c := s.LastConfig.Sanitise()
		s.LastConfig = &c
	}
	return s
}

// cleanName drops control characters and surrounding spaces, and cuts a name
// that is too long to fit on the table.
func cleanName(name string) string {
	name = strings.Map(func(r rune) rune {
		if unicode.IsControl(r) || r == unicode.ReplacementChar {
			return -1
		}
		return r
	}, name)
	if runes := []rune(strings.TrimSpace(name)); len(runes) > maxNameRunes {
		return strings.TrimSpace(string(runes[:maxNameRunes]))
	}
	return strings.TrimSpace(name)
}

// cleanLessons removes empty, oversized and repeated lesson identifiers.
func cleanLessons(ids []string) []string {
	out := []string{}
	for _, id := range ids {
		if id != "" && len(id) <= maxLessonID && len(out) < maxLessons && !slices.Contains(out, id) {
			out = append(out, id)
		}
	}
	return out
}

// Settings returns the settings. Missing or damaged: the defaults.
func (s *Store) Settings() Settings {
	if s.settings == nil {
		v := DefaultSettings() // a field absent from the file keeps its default
		found, err := s.read(settingsFile, &v)
		if err != nil {
			return DefaultSettings() // not remembered: the file may be readable later
		}
		if !found {
			v = DefaultSettings()
		}
		v = v.Sanitise()
		s.settings = &v
	}
	return s.settings.clone()
}

// clone copies the settings, so that nobody changes those kept in memory.
func (v Settings) clone() Settings {
	v.LessonsDone = slices.Clone(v.LessonsDone)
	if v.LastConfig != nil {
		c := *v.LastConfig
		v.LastConfig = &c
	}
	return v
}

// SaveSettings sanitises and writes the settings, and returns what was kept.
func (s *Store) SaveSettings(v Settings) (Settings, error) {
	v = v.Sanitise()
	if s.settings == nil {
		var old Settings
		if _, err := s.read(settingsFile, &old); err != nil {
			s.quarantine(settingsFile) // never seen: keep a copy of what was there
		}
	}
	s.settings = &v
	return v.clone(), s.write(settingsFile, v)
}
