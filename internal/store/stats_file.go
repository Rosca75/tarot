package store

import "slices"

// Stats returns the statistics. Missing, damaged or from another version: empty.
func (s *Store) Stats() Stats {
	if s.loadStats() != nil {
		return s.guess()
	}
	return s.stats.clone()
}

// loadStats reads the file once, then applies the changes made while it could not
// be read.
func (s *Store) loadStats() error {
	if s.stats != nil {
		return nil
	}
	v := NewStats()
	found, err := s.read(statsFile, &v)
	if err != nil {
		return err
	}
	if found && v.Version != statsVersion {
		s.quarantine(statsFile)
		found = false
	}
	if !found {
		v = NewStats()
	}
	tables := v.Tables
	v.Tables = []TableStats{}
	for _, t := range tables { // keeps only real tables, sorted and unique
		if t.Players >= 3 && t.Players <= 5 && t.Level >= 1 && t.Level <= 4 {
			*v.table(t.Players, t.Level) = t
		}
	}
	for _, change := range s.pending {
		change(&v)
		s.unsaved = true
	}
	s.stats, s.pending = &v, nil
	return nil
}

// guess is what to show while the file cannot be read: the changes of this session.
func (s *Store) guess() Stats {
	v := NewStats()
	for _, change := range s.pending {
		change(&v)
	}
	return v
}

// clone copies the statistics, so that nobody changes those kept in memory.
func (s *Stats) clone() Stats {
	v := *s
	v.Tables = slices.Clone(v.Tables)
	return v
}

// ChangeStats applies a change to the statistics and saves them. If the file cannot
// be read or written now, the change is kept and saved with a later one, or by
// FlushStats.
func (s *Store) ChangeStats(change func(*Stats)) error {
	if s.stats == nil {
		s.pending = append(s.pending, change)
	} else {
		change(s.stats)
		s.unsaved = true
	}
	return s.FlushStats()
}

// FlushStats writes the changes that could not be saved earlier, if any.
func (s *Store) FlushStats() error {
	if len(s.pending) == 0 && !s.unsaved {
		return nil
	}
	if err := s.loadStats(); err != nil {
		return err
	}
	err := s.write(statsFile, s.stats)
	s.unsaved = err != nil
	return err
}

// ResetStats empties the statistics.
func (s *Store) ResetStats() error {
	empty := NewStats()
	if err := s.write(statsFile, empty); err != nil {
		return err
	}
	s.stats, s.pending, s.unsaved = &empty, nil, false
	return nil
}
