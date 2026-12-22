package tarot

import (
	"encoding/json"
	"math/bits"
)

// CardSet is a set of cards stored as 78 bits in two integers: bit number i is
// 1 when card i is in the set. Copying a set, or combining two of them, costs a
// couple of processor instructions and never allocates memory. This is what
// lets the computer players simulate thousands of deals per second.
//
// Typical loop over the cards of a set (the original is not modified, since
// "rest" is a copy):
//
//	for rest := set; !rest.IsEmpty(); {
//		c := rest.Pop()
//		...
//	}
type CardSet struct{ lo, hi uint64 }

// Pre-computed sets, built once at start-up by buildMasks.
var suitMasks, trumpsAbove = buildMasks()

// buildMasks returns the cards of each suit, and for each number n from 0 to
// 21, the trumps strictly higher than n.
func buildMasks() (suits [6]CardSet, above [22]CardSet) {
	for c := Card(0); c < DeckSize; c++ {
		suits[c.Suit()].Add(c)
		for n := 0; c.IsTrump() && n < c.Rank(); n++ {
			above[n].Add(c)
		}
	}
	return suits, above
}

// SetOf builds a set from a list of cards. Cards that do not exist are ignored.
func SetOf(cards ...Card) CardSet {
	var s CardSet
	for _, c := range cards {
		s.Add(c)
	}
	return s
}

// AllCards returns the full deck.
func AllCards() CardSet {
	return CardSet{lo: ^uint64(0), hi: 1<<(DeckSize-64) - 1}
}

// SuitCards returns all the cards of a suit (the 21 trumps for Trumps).
func SuitCards(s Suit) CardSet { return suitMasks[s] }

// TrumpsAbove returns the trumps strictly higher than n (0 gives all of them).
func TrumpsAbove(n int) CardSet {
	if n >= 21 {
		return CardSet{}
	}
	return trumpsAbove[max(n, 0)]
}

// Add puts a card in the set.
func (s *CardSet) Add(c Card) {
	if !c.Valid() {
		return
	}
	if c < 64 {
		s.lo |= 1 << uint(c)
	} else {
		s.hi |= 1 << uint(c-64)
	}
}

// Remove takes a card out of the set. Nothing happens if it was not there.
func (s *CardSet) Remove(c Card) {
	if !c.Valid() {
		return
	}
	if c < 64 {
		s.lo &^= 1 << uint(c)
	} else {
		s.hi &^= 1 << uint(c-64)
	}
}

// Has tells whether the card is in the set.
func (s CardSet) Has(c Card) bool {
	if !c.Valid() {
		return false
	}
	if c < 64 {
		return s.lo>>uint(c)&1 == 1
	}
	return s.hi>>uint(c-64)&1 == 1
}

// Len counts the cards.
func (s CardSet) Len() int { return bits.OnesCount64(s.lo) + bits.OnesCount64(s.hi) }

// IsEmpty is true when there is no card at all.
func (s CardSet) IsEmpty() bool { return s.lo|s.hi == 0 }

// Union returns the cards present in s, in o, or in both.
func (s CardSet) Union(o CardSet) CardSet { return CardSet{s.lo | o.lo, s.hi | o.hi} }

// Intersect returns the cards present in both sets.
func (s CardSet) Intersect(o CardSet) CardSet { return CardSet{s.lo & o.lo, s.hi & o.hi} }

// Minus returns the cards of s that are not in o.
func (s CardSet) Minus(o CardSet) CardSet { return CardSet{s.lo &^ o.lo, s.hi &^ o.hi} }

// Contains tells whether every card of o is also in s.
func (s CardSet) Contains(o CardSet) bool { return o.Minus(s).IsEmpty() }

// OfSuit keeps only the cards of one suit.
func (s CardSet) OfSuit(suit Suit) CardSet { return s.Intersect(suitMasks[suit]) }

// Lowest returns the card with the smallest number, or NoCard. Within one suit
// that is the weakest card.
func (s CardSet) Lowest() Card {
	if s.lo != 0 {
		return Card(bits.TrailingZeros64(s.lo))
	}
	if s.hi != 0 {
		return Card(64 + bits.TrailingZeros64(s.hi))
	}
	return NoCard
}

// Highest returns the card with the largest number, or NoCard. Within one suit
// that is the strongest card.
func (s CardSet) Highest() Card {
	if s.hi != 0 {
		return Card(127 - bits.LeadingZeros64(s.hi))
	}
	return Card(63 - bits.LeadingZeros64(s.lo)) // 63-64 = -1 = NoCard if empty
}

// Pop removes the lowest card from the set and returns it (NoCard if empty).
func (s *CardSet) Pop() Card {
	c := s.Lowest()
	s.Remove(c)
	return c
}

// Nth returns the card at position n (0 = lowest), or NoCard. With a random n
// below Len() it draws a random card without building a list.
func (s CardSet) Nth(n int) Card {
	if n < 0 || n >= s.Len() {
		return NoCard
	}
	word, base := s.lo, 0
	if low := bits.OnesCount64(s.lo); n >= low {
		word, base, n = s.hi, 64, n-low
	}
	for ; n > 0; n-- {
		word &= word - 1 // clears the lowest bit that is set
	}
	return Card(base + bits.TrailingZeros64(word))
}

// Points adds up the value of the cards.
func (s CardSet) Points() Half {
	var total Half
	for !s.IsEmpty() {
		total += s.Pop().Value()
	}
	return total
}

// Cards returns the cards as a list, lowest number first. Never nil.
func (s CardSet) Cards() []Card {
	list := make([]Card, 0, s.Len())
	for !s.IsEmpty() {
		list = append(list, s.Pop())
	}
	return list
}

// Display returns the cards in the order of a hand on screen: Excuse, trumps,
// spades, hearts, clubs, diamonds, each from the highest to the lowest.
func (s CardSet) Display() []Card {
	list := make([]Card, 0, s.Len())
	for _, suit := range [...]Suit{ExcuseSuit, Trumps, Spades, Hearts, Clubs, Diamonds} {
		for part := s.OfSuit(suit); !part.IsEmpty(); {
			c := part.Highest()
			part.Remove(c)
			list = append(list, c)
		}
	}
	return list
}

// MarshalJSON writes the set as a list of card names.
func (s CardSet) MarshalJSON() ([]byte, error) { return json.Marshal(s.Cards()) }

// UnmarshalJSON reads a list of card names.
func (s *CardSet) UnmarshalJSON(b []byte) error {
	var list []Card
	if err := json.Unmarshal(b, &list); err != nil {
		return err
	}
	*s = SetOf(list...)
	return nil
}
