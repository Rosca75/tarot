package coach

import (
	"encoding/json"
	"sync"
	"time"

	"tarot/internal/ai"
	"tarot/internal/tarot"
)

// budget is the thinking allowed for one evaluation. The clock only matters on a
// slow computer: a review needs three evaluations at most and must stay discreet.
var budget = ai.Budget{Worlds: 400, Setup: 800, Time: 110 * time.Millisecond}

// notebook keeps the last evaluations. The game creates a new coach for each
// question, so this memory is shared: when the player asks for a hint and then
// plays, the work is done once. The key holds everything the result depends on, so
// the answers are the same with or without it.
var notebook struct {
	sync.Mutex
	pages [6]page
	next  int
}

// page is one evaluation.
type page struct {
	key     string
	options []ai.Option
}

// study is the work of the coach on one situation.
type study struct {
	o       *tarot.Observation
	kind    string
	seed    uint64
	key     string // the observation as text
	options []ai.Option
	advised int // index of what level 4 would choose
}

// study starts working on a situation. nil if the player has nothing to decide.
func (c *Coach) study(o *tarot.Observation) *study {
	kind := kindOf(o)
	if kind == kindNone {
		return nil
	}
	s := &study{o: o, kind: kind, seed: c.seed}
	if s.forced() {
		return s
	}
	text, _ := json.Marshal(o)
	s.key = string(text)
	s.options = s.evaluate(0, nil)
	s.advised = ai.Recommend(*o, s.options)
	return s
}

// forced is true when there is no choice.
func (s *study) forced() bool {
	switch s.kind {
	case kindPlay:
		return s.o.LegalCards.Len() == 1
	case kindCall:
		return len(s.o.Callable) == 1
	case kindBid:
		return len(s.o.LegalBids) == 1
	}
	return false
}

// evaluate asks level 4 what each action is worth. round makes independent
// evaluations of the same thing. pile, if any, is a discard to judge: it is then the
// first option.
func (s *study) evaluate(round uint64, pile []tarot.Card) []ai.Option {
	seed := s.seed + round
	head, _ := json.Marshal([]any{seed, pile})
	key := string(head) + s.key
	notebook.Lock()
	for _, p := range notebook.pages {
		if p.key == key {
			notebook.Unlock()
			return p.options
		}
	}
	notebook.Unlock()

	var options []ai.Option
	if pile != nil {
		options = ai.EvaluateDiscard(*s.o, pile, budget, tarot.NewRand(seed))
	} else {
		options = ai.Evaluate(*s.o, budget, tarot.NewRand(seed))
	}
	notebook.Lock()
	notebook.pages[notebook.next] = page{key, options}
	notebook.next = (notebook.next + 1) % len(notebook.pages)
	notebook.Unlock()
	return options
}

// stake is what one point of a simple contract is worth in the player's score.
// Dividing by it gives gaps that mean the same thing in a Petite and in a Garde
// sans, for the taker and for a defender.
func stake(o *tarot.Observation) float64 {
	shares := 1
	switch {
	case o.Taker < 0:
		shares = o.Players - 1 // bidding: the player thinks as the taker
	case o.Seat == o.Taker && o.Players == 5 && !o.TakerAlone:
		shares = 2 // the partner receives the rest
	case o.Seat == o.Taker:
		shares = o.Players - 1
	}
	return float64(shares * max(o.Contract.Multiplier(), 1))
}

// hint is the advised action with its reasons.
func (s *study) hint() Hint {
	if s == nil {
		return Hint{Kind: kindNone, Reasons: []Reason{}}
	}
	switch s.kind {
	case kindBid:
		return s.hintBid()
	case kindCall:
		return s.hintCall()
	case kindDiscard:
		return s.hintDiscard()
	case kindAnnounce:
		return s.hintAnnounce()
	}
	return s.hintPlay()
}

// percent turns a probability into a whole number.
func percent(p float64) int { return int(p*100 + 0.5) }
