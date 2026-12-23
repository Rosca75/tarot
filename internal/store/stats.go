package store

import (
	"cmp"
	"slices"
)

// statsVersion is to be increased if the format of stats.json changes.
const statsVersion = 1

// Tally counts contracts taken (or played) and how many succeeded.
type Tally struct {
	Taken int `json:"taken"`
	Made  int `json:"made"`
}

// Contracts counts the human's own contracts, one Tally per bid.
type Contracts struct {
	Petite      Tally `json:"petite"`
	Garde       Tally `json:"garde"`
	GardeSans   Tally `json:"gardeSans"`
	GardeContre Tally `json:"gardeContre"`
}

// Slams counts the slams of the human as taker.
type Slams struct {
	Announced int `json:"announced"`
	Made      int `json:"made"`
}

// Poignees counts the handfuls declared by the human.
type Poignees struct {
	Simple int `json:"simple"`
	Double int `json:"double"`
	Triple int `json:"triple"`
}

// Streak counts consecutive deals won.
type Streak struct {
	Current int `json:"current"`
	Best    int `json:"best"`
}

// StatLine is one set of counters (see docs/01-ARCHITECTURE.md §3).
type StatLine struct {
	Deals         int       `json:"deals"`
	DealsWon      int       `json:"dealsWon"`
	Matches       int       `json:"matches"`
	MatchesWon    int       `json:"matchesWon"`
	Contracts     Contracts `json:"contracts"`
	Partner       Tally     `json:"partner"` // the human as called partner
	Defence       Tally     `json:"defence"` // made = contract defeated
	TotalScore    int       `json:"totalScore"`
	BestDealScore int       `json:"bestDealScore"`
	Slams         Slams     `json:"slams"`
	PetitAuBout   int       `json:"petitAuBout"`
	Poignees      Poignees  `json:"poignees"`
	Streak        Streak    `json:"streak"`
}

// TableStats are the counters for one number of players and one level.
type TableStats struct {
	Players int `json:"players"`
	Level   int `json:"level"`
	StatLine
}

// Stats is the content of stats.json.
type Stats struct {
	Version int          `json:"version"`
	Totals  StatLine     `json:"totals"`
	Tables  []TableStats `json:"tables"`
}

// Role of the human in a deal.
const (
	RoleTaker   = "taker"
	RolePartner = "partner"
	RoleDefence = "defence"
)

// DealRecord is what one scored deal adds to the statistics.
type DealRecord struct {
	Role          string // RoleTaker, RolePartner or RoleDefence
	Bid           string // contract of the deal
	Made          bool   // the contract was made
	Score         int    // score of the human for the deal
	SlamAnnounced bool   // human taker only
	SlamMade      bool   // human taker only
	PetitAuBout   bool   // the bonus went to the human's side
	Poignee       string // handful declared by the human: "", simple, double, triple
}

// tally returns the counter of one bid, or nil for an unknown name.
func (c *Contracts) tally(bid string) *Tally {
	switch bid {
	case "petite":
		return &c.Petite
	case "garde":
		return &c.Garde
	case "gardeSans":
		return &c.GardeSans
	case "gardeContre":
		return &c.GardeContre
	}
	return nil
}

// count adds one if ok is true.
func count(n *int, ok bool) {
	if ok {
		*n++
	}
}

// addRole updates the counters that depend on the side the human was on.
func (l *StatLine) addRole(r DealRecord) {
	switch r.Role {
	case RoleTaker:
		if t := l.Contracts.tally(r.Bid); t != nil {
			t.Taken++
			count(&t.Made, r.Made)
		}
		count(&l.Slams.Announced, r.SlamAnnounced)
		count(&l.Slams.Made, r.SlamMade)
	case RolePartner:
		l.Partner.Taken++
		count(&l.Partner.Made, r.Made)
	case RoleDefence:
		l.Defence.Taken++
		count(&l.Defence.Made, !r.Made)
	}
}

// add counts one scored deal.
func (l *StatLine) add(r DealRecord) {
	l.Deals++
	l.addRole(r)
	l.TotalScore += r.Score
	l.BestDealScore = max(l.BestDealScore, r.Score)
	count(&l.PetitAuBout, r.PetitAuBout)
	count(&l.Poignees.Simple, r.Poignee == "simple")
	count(&l.Poignees.Double, r.Poignee == "double")
	count(&l.Poignees.Triple, r.Poignee == "triple")
	if r.Score > 0 {
		l.DealsWon++
		l.Streak.Current++
		l.Streak.Best = max(l.Streak.Best, l.Streak.Current)
	} else {
		l.Streak.Current = 0
	}
}

// NewStats returns empty statistics.
func NewStats() Stats { return Stats{Version: statsVersion, Tables: []TableStats{}} }

// table returns the counters of a table, creating them in order if needed.
func (s *Stats) table(players, level int) *TableStats {
	order := func(t TableStats, _ int) int {
		return cmp.Or(cmp.Compare(t.Players, players), cmp.Compare(t.Level, level))
	}
	i, found := slices.BinarySearchFunc(s.Tables, 0, order)
	if !found {
		s.Tables = slices.Insert(s.Tables, i, TableStats{Players: players, Level: level})
	}
	return &s.Tables[i]
}

// AddDeal counts one scored deal played at the given table.
func (s *Stats) AddDeal(players, level int, r DealRecord) {
	s.Totals.add(r)
	s.table(players, level).add(r)
}

// AddMatch counts one finished match.
func (s *Stats) AddMatch(players, level int, won bool) {
	for _, l := range []*StatLine{&s.Totals, &s.table(players, level).StatLine} {
		l.Matches++
		count(&l.MatchesWon, won)
	}
}

// Stats reads the statistics. Missing, damaged or from another version: empty.
func (s *Store) Stats() Stats {
	v := NewStats()
	if !s.read(statsFile, &v) {
		return NewStats()
	}
	if v.Version != statsVersion {
		s.quarantine(statsFile)
		return NewStats()
	}
	tables := v.Tables
	v.Tables = []TableStats{}
	for _, t := range tables { // keeps only real tables, sorted and unique
		if t.Players >= 3 && t.Players <= 5 && t.Level >= 1 && t.Level <= 4 {
			*v.table(t.Players, t.Level) = t
		}
	}
	return v
}

// SaveStats writes the statistics.
func (s *Store) SaveStats(v Stats) error { return s.write(statsFile, v) }
