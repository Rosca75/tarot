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
	"time"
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
// concurrent use: the caller (App) holds a lock. The settings and the statistics
// are read once and then kept in memory: a file that cannot be read for a moment
// (antivirus, backup, synchronised folder) must never be replaced by an empty one.
type Store struct {
	dir      string
	settings *Settings       // nil until settings.json has been read
	stats    *Stats          // nil until stats.json has been read
	pending  []func(*Stats)  // changes made while stats.json could not be read
	unsaved  bool            // stats holds changes that are not in the file yet
	failing  map[string]bool // files that could not be read or written the last time
}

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
	return &Store{dir: dir, failing: map[string]bool{}}
}

// Dir returns the data directory.
func (s *Store) Dir() string { return s.dir }

// Healthy is false while something cannot be saved.
func (s *Store) Healthy() bool { return len(s.failing) == 0 }

// note remembers whether the last operation on a file worked.
func (s *Store) note(name string, err error) {
	if err == nil {
		delete(s.failing, name)
	} else {
		s.failing[name] = true
	}
}

// Windows refuses to read or replace a file that another program has open. It
// rarely lasts, so we insist a little before giving up.
const (
	attempts = 5
	pause    = 40 * time.Millisecond
)

// insist repeats an operation on a file until it works or the file is missing. A
// file that has already resisted is tried only once, not to slow the game down.
func (s *Store) insist(name string, f func() error) error {
	err := f()
	for i := 1; i < attempts && !s.failing[name] && err != nil && !errors.Is(err, fs.ErrNotExist); i++ {
		time.Sleep(pause)
		err = f()
	}
	return err
}

// read decodes a file into v. found is false when there is no usable file; in that
// case v may have been partly filled and must be thrown away. An error means that
// there is a file, perhaps a good one, that cannot be read now: it must not be
// overwritten as if it did not exist.
func (s *Store) read(name string, v any) (found bool, err error) {
	var data []byte
	err = s.insist(name, func() (err error) {
		data, err = os.ReadFile(filepath.Join(s.dir, name))
		return err
	})
	if errors.Is(err, fs.ErrNotExist) {
		return false, nil
	}
	s.note(name, err)
	if err != nil {
		log.Printf("[store] cannot read %s: %v", name, err)
		return false, err
	}
	if err := json.Unmarshal(data, v); err != nil {
		log.Printf("[store] %s is damaged: %v", name, err)
		s.quarantine(name)
		return false, nil
	}
	return true, nil
}

// quarantine puts a damaged file aside, so that it can be looked at later.
func (s *Store) quarantine(name string) {
	path := filepath.Join(s.dir, name)
	if err := os.Rename(path, path+".bad"); err != nil && !errors.Is(err, fs.ErrNotExist) {
		log.Printf("[store] cannot set %s aside: %v", name, err)
	}
}

// write replaces a file and remembers whether it worked.
func (s *Store) write(name string, v any) error {
	err := s.replace(name, v)
	s.note(name, err)
	return err
}

// replace writes a file atomically: the new content goes into a temporary file
// that is then renamed over the old one. A crash leaves one of the two versions,
// never half of one.
func (s *Store) replace(name string, v any) error {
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
	return s.insist(name, func() error { return os.Rename(tmp.Name(), filepath.Join(s.dir, name)) })
}

// LoadGame decodes the saved game into v; false if there is none.
func (s *Store) LoadGame(v any) bool {
	if info, err := os.Stat(filepath.Join(s.dir, saveFile)); err == nil && info.Size() == 0 {
		return false // emptied by DeleteGame
	}
	found, _ := s.read(saveFile, v)
	return found
}

// SaveGame replaces the saved game.
func (s *Store) SaveGame(v any) error { return s.write(saveFile, v) }

// DiscardGame sets aside a saved game that decodes but makes no sense.
func (s *Store) DiscardGame() { s.quarantine(saveFile) }

// DeleteGame removes the saved game. It is not an error if there is none. In a
// folder that refuses the removal, emptying the file does as well.
func (s *Store) DeleteGame() error {
	path := filepath.Join(s.dir, saveFile)
	err := s.insist(saveFile, func() error { return os.Remove(path) })
	if errors.Is(err, fs.ErrNotExist) || err != nil && os.Truncate(path, 0) == nil {
		err = nil
	}
	s.note(saveFile, err)
	return err
}
