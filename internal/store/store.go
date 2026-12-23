// Package store keeps what must survive a restart: the settings, the statistics
// and the game in progress. Each is one JSON file in the user configuration
// directory. A file that cannot be read never stops the application: it is
// renamed with a ".bad" suffix and the default values are used instead.
package store

import (
	"encoding/json"
	"errors"
	"io/fs"
	"log"
	"os"
	"path/filepath"
)

// EnvDir is the environment variable that replaces the data directory (tests).
const EnvDir = "TAROT_DATA_DIR"

// Names of the files in the data directory.
const (
	settingsFile = "settings.json"
	statsFile    = "stats.json"
	saveFile     = "save.json"
)

// Store reads and writes the files of one data directory. It is not safe for
// concurrent use: the caller (App) holds a lock.
type Store struct{ dir string }

// New opens the store in dir. An empty dir means TAROT_DATA_DIR if it is set,
// otherwise the "Tarot" folder of the user configuration directory
// (%AppData% on Windows, ~/.config on Linux). The folder is created on the
// first write only.
func New(dir string) *Store {
	if dir == "" {
		dir = os.Getenv(EnvDir)
	}
	if dir == "" {
		base, err := os.UserConfigDir()
		if err != nil {
			log.Printf("[store] no user configuration directory: %v", err)
			base = os.TempDir()
		}
		dir = filepath.Join(base, "Tarot")
	}
	return &Store{dir: dir}
}

// Dir returns the data directory.
func (s *Store) Dir() string { return s.dir }

// read decodes a file into v. It returns false when there is no usable file;
// in that case v may have been partly filled and must be thrown away.
func (s *Store) read(name string, v any) bool {
	data, err := os.ReadFile(filepath.Join(s.dir, name))
	if errors.Is(err, fs.ErrNotExist) {
		return false
	}
	if err != nil {
		log.Printf("[store] cannot read %s: %v", name, err)
		return false
	}
	if err := json.Unmarshal(data, v); err != nil {
		log.Printf("[store] %s is damaged: %v", name, err)
		s.quarantine(name)
		return false
	}
	return true
}

// quarantine puts a damaged file aside, so that it can be looked at later.
func (s *Store) quarantine(name string) {
	path := filepath.Join(s.dir, name)
	if err := os.Rename(path, path+".bad"); err != nil && !errors.Is(err, fs.ErrNotExist) {
		log.Printf("[store] cannot set %s aside: %v", name, err)
	}
}

// write replaces a file atomically: the new content goes into a temporary file
// that is then renamed over the old one. A crash leaves one of the two versions,
// never half of one.
func (s *Store) write(name string, v any) error {
	data, err := json.Marshal(v)
	if err != nil {
		return err
	}
	if err := os.MkdirAll(s.dir, 0o700); err != nil {
		return err
	}
	tmp, err := os.CreateTemp(s.dir, name+".*.tmp")
	if err != nil {
		return err
	}
	defer os.Remove(tmp.Name()) // does nothing once the file has been renamed
	_, err = tmp.Write(data)
	if err == nil {
		err = tmp.Sync()
	}
	if closeErr := tmp.Close(); err == nil {
		err = closeErr
	}
	if err != nil {
		return err
	}
	return os.Rename(tmp.Name(), filepath.Join(s.dir, name))
}

// LoadGame decodes the saved game into v; false if there is none.
func (s *Store) LoadGame(v any) bool { return s.read(saveFile, v) }

// SaveGame replaces the saved game.
func (s *Store) SaveGame(v any) error { return s.write(saveFile, v) }

// DiscardGame sets aside a saved game that decodes but makes no sense.
func (s *Store) DiscardGame() { s.quarantine(saveFile) }

// DeleteGame removes the saved game. It is not an error if there is none.
func (s *Store) DeleteGame() error {
	err := os.Remove(filepath.Join(s.dir, saveFile))
	if errors.Is(err, fs.ErrNotExist) {
		return nil
	}
	return err
}
