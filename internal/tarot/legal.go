package tarot

// Play is one card put on the table by one player.
type Play struct {
	Seat int  `json:"seat"`
	Card Card `json:"card"`
}

// Trick is a trick, finished (Winner is a seat) or not (Winner is -1).
type Trick struct {
	Leader int    `json:"leader"`
	Plays  []Play `json:"plays"`
	Winner int    `json:"winner"`
}

// trickState sums up what matters in the cards already on the table: the suit
// that was asked for (ExcuseSuit while nobody has set one) and the number of
// the highest trump (0 if none).
func trickState(trick []Play) (led Suit, highestTrump int) {
	led = ExcuseSuit
	for _, p := range trick {
		if p.Card.IsExcuse() {
			continue // the Excuse never asks for a suit
		}
		if led == ExcuseSuit {
			led = p.Card.Suit()
		}
		if p.Card.IsTrump() {
			highestTrump = max(highestTrump, p.Card.Rank())
		}
	}
	return led, highestTrump
}

// LedSuit returns the suit to follow, or ExcuseSuit if none is set yet (empty
// trick, or only the Excuse on the table).
func LedSuit(trick []Play) Suit {
	led, _ := trickState(trick)
	return led
}

// LegalPlays returns the cards of the hand that may be played on the trick.
//
// leadBan concerns the first trick with five players only: it is the called
// card, whose suit may not be led (except with that very card). Give NoCard in
// every other situation. The function allocates nothing.
func LegalPlays(hand CardSet, trick []Play, leadBan Card) CardSet {
	if len(trick) == 0 {
		return legalLeads(hand, leadBan)
	}
	led, highest := trickState(trick)
	if led == ExcuseSuit {
		return hand // only the Excuse is there: this card sets the suit
	}
	excuse := hand.OfSuit(ExcuseSuit) // always playable
	if led != Trumps {
		if follow := hand.OfSuit(led); !follow.IsEmpty() {
			return follow.Union(excuse)
		}
	}
	trumps := hand.OfSuit(Trumps)
	if trumps.IsEmpty() {
		return hand // nothing to follow with, nothing to ruff with
	}
	if over := trumps.Intersect(TrumpsAbove(highest)); !over.IsEmpty() {
		return over.Union(excuse)
	}
	return trumps.Union(excuse) // cannot go over: any trump will do
}

// legalLeads returns the cards that may open a trick.
func legalLeads(hand CardSet, leadBan Card) CardSet {
	if leadBan == NoCard {
		return hand
	}
	forbidden := SuitCards(leadBan.Suit())
	forbidden.Remove(leadBan)
	if allowed := hand.Minus(forbidden); !allowed.IsEmpty() {
		return allowed
	}
	return hand // the player has nothing else
}

// WhyBlocked explains with a RuleError code why a card of the hand cannot be
// played on the trick. It returns "" if the card is legal.
func WhyBlocked(hand CardSet, trick []Play, leadBan Card, c Card) string {
	if !hand.Has(c) {
		return ErrCardNotInHand
	}
	if LegalPlays(hand, trick, leadBan).Has(c) {
		return ""
	}
	if len(trick) == 0 {
		return ErrCalledSuitForbidden
	}
	led := LedSuit(trick)
	switch {
	case led != Trumps && !hand.OfSuit(led).IsEmpty():
		return ErrMustFollowSuit
	case c.IsTrump():
		return ErrMustOvertrump // a trump is only refused for being too low
	}
	return ErrMustTrump
}

// TrickWinner returns the seat currently winning the trick, or -1 if the table
// is empty or holds nothing but the Excuse. The rare case where the Excuse wins
// the last trick of a slam is handled when the trick is collected.
func TrickWinner(plays []Play) int {
	winner, best := -1, NoCard
	for _, p := range plays {
		if p.Card.IsExcuse() {
			continue
		}
		if best == NoCard || beats(p.Card, best) {
			winner, best = p.Seat, p.Card
		}
	}
	return winner
}

// beats tells whether card c, played later, takes the trick from card best.
func beats(c, best Card) bool {
	// Trumps are numbered after the suits, and cards of a suit are in order, so
	// a larger number wins as soon as c is a trump or of the same suit.
	return c > best && (c.IsTrump() || c.Suit() == best.Suit())
}
