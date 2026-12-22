package tarot

import (
	"fmt"
	"math/rand/v2"
	"slices"
)

// NewRand returns a random generator that always produces the same sequence
// for the same seed, so that any deal can be replayed.
func NewRand(seed uint64) *rand.Rand {
	return rand.New(rand.NewPCG(seed, 0x7461726f74)) // the constant spells "tarot"
}

// Bid is a level of bidding. A higher number beats a lower one.
type Bid int8

const (
	Pass Bid = iota
	Petite
	Garde
	GardeSans
	GardeContre
)

var bidNames = [...]string{"pass", "petite", "garde", "gardeSans", "gardeContre"}

// Valid tells whether b is one of the five constants.
func (b Bid) Valid() bool { return b >= Pass && b <= GardeContre }

// String returns the name used in JSON.
func (b Bid) String() string {
	if !b.Valid() {
		return "?"
	}
	return bidNames[b]
}

// Multiplier is the factor applied to the score of the contract.
func (b Bid) Multiplier() int {
	if !b.Valid() {
		return 0
	}
	return [...]int{0, 1, 2, 4, 6}[b]
}

// ShowsDog is true for the contracts where the dog is turned face up and goes
// to the taker (Petite and Garde).
func (b Bid) ShowsDog() bool { return b == Petite || b == Garde }

// MarshalText writes the bid by name in JSON.
func (b Bid) MarshalText() ([]byte, error) {
	if !b.Valid() {
		return nil, fmt.Errorf("tarot: invalid bid %d", int(b))
	}
	return []byte(b.String()), nil
}

// UnmarshalText reads a bid from its name.
func (b *Bid) UnmarshalText(text []byte) error {
	i := slices.Index(bidNames[:], string(text))
	if i < 0 {
		return fmt.Errorf("tarot: unknown bid %q", text)
	}
	*b = Bid(i)
	return nil
}

// Phase is the moment of the deal we are in; it says which action is expected.
type Phase string

const (
	Bidding    Phase = "bidding"    // Bid
	Calling    Phase = "calling"    // Call (5 players only)
	Discarding Phase = "discarding" // Discard (Petite, Garde)
	Announcing Phase = "announcing" // Announce (Garde sans, Garde contre)
	Playing    Phase = "playing"    // Play
	TrickDone  Phase = "trickDone"  // CollectTrick
	Scored     Phase = "scored"     // over, Result is available
)

// Poignee is the level of a "handful", a bonus for showing many trumps.
type Poignee string

const (
	NoPoignee     Poignee = ""
	SimplePoignee Poignee = "simple"
	DoublePoignee Poignee = "double"
	TriplePoignee Poignee = "triple"
)

// Points is the bonus given by the handful, in full points.
func (p Poignee) Points() int {
	switch p {
	case SimplePoignee:
		return 20
	case DoublePoignee:
		return 30
	case TriplePoignee:
		return 40
	}
	return 0
}

// Rules gives everything that depends on the number of players (3, 4 or 5).
type Rules struct{ Players int }

// HandSize is the number of cards dealt to each player.
func (r Rules) HandSize() int { return (DeckSize - r.DogSize()) / r.Players }

// DogSize is the number of cards in the dog, also the number to discard.
func (r Rules) DogSize() int {
	if r.Players == 5 {
		return 3
	}
	return 6
}

// PacketSize is how many cards are given at a time when dealing.
func (r Rules) PacketSize() int {
	if r.Players == 3 {
		return 4
	}
	return 3
}

// PoigneeSizes returns the number of trumps needed for a simple, double and
// triple handful, in that order.
func (r Rules) PoigneeSizes() [3]int {
	switch r.Players {
	case 3:
		return [3]int{13, 15, 18}
	case 5:
		return [3]int{8, 10, 13}
	}
	return [3]int{10, 13, 15}
}

// PoigneeSize returns the number of trumps to show for one level (0 for none).
func (r Rules) PoigneeSize(p Poignee) int {
	switch p {
	case SimplePoignee:
		return r.PoigneeSizes()[0]
	case DoublePoignee:
		return r.PoigneeSizes()[1]
	case TriplePoignee:
		return r.PoigneeSizes()[2]
	}
	return 0
}

// Target returns what the attack must reach with the given number of oudlers
// (0 to 3): 56, 51, 41 or 36 points, expressed in half-points.
func Target(oudlers int) Half {
	return [...]Half{112, 102, 82, 72}[min(max(oudlers, 0), 3)]
}

// Codes carried by a RuleError. The frontend translates them.
const (
	ErrNotYourTurn           = "notYourTurn"
	ErrWrongPhase            = "wrongPhase"
	ErrBidTooLow             = "bidTooLow"
	ErrCardNotInHand         = "cardNotInHand"
	ErrMustFollowSuit        = "mustFollowSuit"
	ErrMustTrump             = "mustTrump"
	ErrMustOvertrump         = "mustOvertrump"
	ErrCalledSuitForbidden   = "calledSuitForbidden"
	ErrBadDiscardCount       = "badDiscardCount"
	ErrCannotDiscardKing     = "cannotDiscardKing"
	ErrCannotDiscardOudler   = "cannotDiscardOudler"
	ErrTrumpDiscardNotNeeded = "trumpDiscardNotNeeded"
	ErrCardNotCallable       = "cardNotCallable"
	ErrPoigneeNotAvailable   = "poigneeNotAvailable"
)

// RuleError is returned when an action is against the rules. The deal is never
// modified by an action that returns an error.
type RuleError struct{ Code string }

// Error makes RuleError a normal Go error.
func (e *RuleError) Error() string { return "tarot: " + e.Code }

// ruleErr is a shortcut to build the error of a given code.
func ruleErr(code string) error { return &RuleError{Code: code} }
