// Package tarot is the rules engine: cards, bidding, dog, play and scoring of
// the French game of Tarot (see docs/03-RULES.md).
//
// It is pure: no input/output, no clock, no global randomness, no strategy.
// The same starting cards and the same actions always give the same result.
package tarot

import (
	"fmt"
	"strconv"
)

// Card identifies one of the 78 cards by a number from 0 to 77.
// Spades are 0..13, hearts 14..27, diamonds 28..41, clubs 42..55 (each from
// the ace up to the king), trumps 1 to 21 are 56..76 and the Excuse is 77.
type Card int8

const (
	NoCard     Card = -1 // "no card": nothing called, nothing found
	firstTrump Card = 56
	Petit      Card = 56 // trump 1, the smallest and most fragile oudler
	TwentyOne  Card = 76 // trump 21, the strongest card
	Excuse     Card = 77 // the mouse
	DeckSize        = 78 // number of cards in the whole deck
	MaxPlayers      = 5  // size of the per-seat arrays
)

// Ranks of the court cards in a suit; pip cards have ranks 1 to 10.
const (
	Jack   = 11
	Knight = 12
	Queen  = 13
	King   = 14
)

// Suit is the family of a card. The Excuse belongs to none of the others, so
// it has a value of its own.
type Suit int8

const (
	Spades Suit = iota
	Hearts
	Diamonds
	Clubs
	Trumps
	ExcuseSuit
)

// suitLetters holds the prefix used in card names, in the order of the constants.
var suitLetters = [...]string{"S", "H", "D", "C", "T", "EX"}

// String gives the letter used in card names ("S", "H", "D", "C", "T", "EX").
func (s Suit) String() string {
	if s < 0 || int(s) >= len(suitLetters) {
		return "?"
	}
	return suitLetters[s]
}

// Half is a number of points counted in half-points, so that we never need
// decimals: 182 half-points are the 91 points of the deck.
type Half int

// TotalHalf is the value of the whole deck.
const TotalHalf Half = 182

// NewCard builds a card from its suit and rank (1..14 for a suit, 1..21 for a
// trump, ignored for the Excuse). It returns NoCard if they make no sense.
func NewCard(s Suit, rank int) Card {
	switch {
	case s == ExcuseSuit:
		return Excuse
	case s == Trumps && rank >= 1 && rank <= 21:
		return firstTrump + Card(rank-1)
	case s >= Spades && s <= Clubs && rank >= 1 && rank <= King:
		return Card(int(s)*14 + rank - 1)
	}
	return NoCard
}

// Valid tells whether c is really one of the 78 cards.
func (c Card) Valid() bool { return c >= 0 && c < DeckSize }

// Suit returns the family of the card.
func (c Card) Suit() Suit {
	switch {
	case c == Excuse:
		return ExcuseSuit
	case c >= firstTrump:
		return Trumps
	}
	return Suit(c / 14)
}

// Rank returns 1..14 in a suit, 1..21 for a trump and 0 for the Excuse.
func (c Card) Rank() int {
	switch {
	case c == Excuse:
		return 0
	case c >= firstTrump:
		return int(c-firstTrump) + 1
	}
	return int(c%14) + 1
}

// IsTrump is true for the 21 numbered trumps. The Excuse is NOT a trump here.
func (c Card) IsTrump() bool { return c >= firstTrump && c <= TwentyOne }

// IsExcuse is true for the Excuse only.
func (c Card) IsExcuse() bool { return c == Excuse }

// IsOudler is true for the three "bouts": trump 1, trump 21 and the Excuse.
func (c Card) IsOudler() bool { return c == Petit || c == TwentyOne || c == Excuse }

// Value returns what the card is worth, in half-points.
func (c Card) Value() Half {
	if c.IsOudler() {
		return 9
	}
	if c.IsTrump() {
		return 1
	}
	switch c.Rank() {
	case King:
		return 9
	case Queen:
		return 7
	case Knight:
		return 5
	case Jack:
		return 3
	}
	return 1
}

// String returns the short name used everywhere outside Go: "S1", "H14",
// "T21", "EX". NoCard gives an empty string.
func (c Card) String() string {
	switch {
	case !c.Valid():
		return ""
	case c == Excuse:
		return "EX"
	}
	return c.Suit().String() + strconv.Itoa(c.Rank())
}

// ParseCard is the inverse of String.
func ParseCard(s string) (Card, error) {
	if s == "EX" {
		return Excuse, nil
	}
	if len(s) >= 2 {
		rank, err := strconv.Atoi(s[1:])
		for suit := Spades; err == nil && suit <= Trumps; suit++ {
			c := NewCard(suit, rank)
			// Comparing with String refuses odd spellings such as "S01".
			if c != NoCard && c.String() == s {
				return c, nil
			}
		}
	}
	return NoCard, fmt.Errorf("tarot: unknown card %q", s)
}

// MarshalText lets encoding/json write a card as its short name.
func (c Card) MarshalText() ([]byte, error) { return []byte(c.String()), nil }

// UnmarshalText lets encoding/json read a card from its short name.
// An empty text means NoCard.
func (c *Card) UnmarshalText(b []byte) error {
	if len(b) == 0 {
		*c = NoCard
		return nil
	}
	parsed, err := ParseCard(string(b))
	if err != nil {
		return err
	}
	*c = parsed
	return nil
}
