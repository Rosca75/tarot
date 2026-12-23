package game

import "tarot/internal/tarot"

// Event is one thing that happened, for the interface to animate. Only the
// fields that make sense for its Type are present.
type Event struct {
	Type    string        `json:"type"`
	Seat    *int          `json:"seat,omitempty"`
	Dealer  *int          `json:"dealer,omitempty"`
	From    *int          `json:"from,omitempty"`
	Card    *tarot.Card   `json:"card,omitempty"`
	Cards   []tarot.Card  `json:"cards,omitempty"`
	Trumps  *[]tarot.Card `json:"trumps,omitempty"`
	Bid     string        `json:"bid,omitempty"`
	Level   string        `json:"level,omitempty"`
	Points  *tarot.Half   `json:"points,omitempty"`
	Ranking []int         `json:"ranking,omitempty"` // seats, best first
}

// Event types, in the order they can occur.
const (
	evGameStart       = "gameStart"
	evDeal            = "deal"
	evPetitSec        = "petitSec"
	evBid             = "bid"
	evAllPass         = "allPass"
	evContract        = "contract"
	evCall            = "call"
	evDogReveal       = "dogReveal"
	evDogTaken        = "dogTaken"
	evDiscardDone     = "discardDone"
	evChelem          = "chelem"
	evPoignee         = "poignee"
	evPlay            = "play"
	evPartnerRevealed = "partnerRevealed"
	evTrickWon        = "trickWon"
	evExcuseKept      = "excuseKept"
	evPetitCaptured   = "petitCaptured"
	evPetitAuBout     = "petitAuBout"
	evDealScored      = "dealScored"
	evMatchOver       = "matchOver"
)

// ptr gives a pointer to a copy of v, for the optional fields.
func ptr[T any](v T) *T { return &v }

// seatEvent is an event that concerns one player.
func seatEvent(kind string, seat int) Event { return Event{Type: kind, Seat: ptr(seat)} }
