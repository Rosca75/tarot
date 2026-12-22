package tarot

import (
	"encoding/json"
	"fmt"
)

// A deal is saved as a list of what happened: the cards dealt, then every
// action. Loading replays these actions through the normal methods. So a save
// always gives back exactly the same deal, at any moment, and a damaged or
// modified file is refused with an error instead of putting the game in an
// impossible state.

// saveVersion is to be increased if the format changes.
const saveVersion = 1

// savedPlay is one card played, with the handful declared just before.
type savedPlay struct {
	Card    Card    `json:"card"`
	Poignee Poignee `json:"poignee,omitempty"`
}

// savedDeal is the JSON form of a Deal.
type savedDeal struct {
	Version   int         `json:"version"`
	Players   int         `json:"players"`
	Dealer    int         `json:"dealer"`
	Hands     [][]Card    `json:"hands"`
	Dog       []Card      `json:"dog"`
	Bids      []Bid       `json:"bids"`
	Called    Card        `json:"called"`
	Discard   []Card      `json:"discard"`
	Started   bool        `json:"started"` // the discard or the announcement is done
	Chelem    bool        `json:"chelem"`
	Plays     []savedPlay `json:"plays"`
	Collected int         `json:"collected"` // number of tricks collected
}

// MarshalJSON writes the deal, hidden cards included: it is meant for the save
// file only, never for the interface.
func (d *Deal) MarshalJSON() ([]byte, error) {
	s := savedDeal{
		Version: saveVersion, Players: d.Players(), Dealer: d.dealer, Dog: d.dog.Cards(),
		Bids: []Bid{}, Called: d.called, Discard: d.discard.Cards(), Chelem: d.chelem,
		Started: d.phase == Playing || d.phase == TrickDone || d.phase == Scored,
		Plays:   []savedPlay{}, Collected: len(d.tricks),
	}
	for seat := range d.Players() {
		s.Hands = append(s.Hands, d.dealt[seat].Cards())
	}
	for _, b := range d.bids {
		s.Bids = append(s.Bids, b.Bid)
	}
	declared := map[int]Poignee{}
	for _, p := range d.poignees {
		declared[p.Seat] = p.Level
	}
	for _, t := range append(d.Tricks(), d.trick) {
		for _, p := range t.Plays {
			// A handful goes with the first card of the player: once written,
			// it is removed so as not to be repeated.
			s.Plays = append(s.Plays, savedPlay{Card: p.Card, Poignee: declared[p.Seat]})
			delete(declared, p.Seat)
		}
	}
	return json.Marshal(s)
}

// UnmarshalJSON rebuilds the deal by replaying what was saved. On error, the
// deal is left untouched.
func (d *Deal) UnmarshalJSON(b []byte) error {
	var s savedDeal
	if err := json.Unmarshal(b, &s); err != nil {
		return err
	}
	if s.Version != saveVersion {
		return fmt.Errorf("tarot: saved deal version %d, want %d", s.Version, saveVersion)
	}
	loaded, err := NewDealFrom(s.Players, s.Dealer, s.Hands, s.Dog)
	if err != nil {
		return err
	}
	if err := loaded.replay(s); err != nil {
		return fmt.Errorf("tarot: saved deal: %w", err)
	}
	*d = *loaded
	return nil
}

// replay performs the saved actions, in order, on a freshly dealt deal.
func (d *Deal) replay(s savedDeal) error {
	for _, b := range s.Bids {
		if err := d.Bid(d.turn, b); err != nil {
			return err
		}
	}
	if s.Called != NoCard {
		if err := d.Call(d.turn, s.Called); err != nil {
			return err
		}
	}
	if !s.Started {
		if len(s.Plays) > 0 || s.Collected > 0 {
			return ruleErr(ErrWrongPhase)
		}
		return nil
	}
	start := func() error { return d.Discard(d.turn, s.Discard, s.Chelem) }
	if d.phase == Announcing {
		start = func() error { return d.Announce(d.turn, s.Chelem) }
	}
	if err := start(); err != nil {
		return err
	}
	return d.replayPlays(s)
}

// replayPlays plays the saved cards, and collects the tricks that had been.
func (d *Deal) replayPlays(s savedDeal) error {
	for _, p := range s.Plays {
		if err := d.Play(d.turn, p.Card, p.Poignee); err != nil {
			return err
		}
		if d.phase == TrickDone && len(d.tricks) < s.Collected {
			if _, err := d.CollectTrick(); err != nil {
				return err
			}
		}
	}
	if len(d.tricks) != s.Collected {
		return ruleErr(ErrWrongPhase)
	}
	return nil
}
