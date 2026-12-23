// Package game runs a match: who sits where, the successive deals, the scores,
// what the interface is allowed to see (View), what just happened (Event), the
// saved game and the statistics. The rules themselves are in internal/tarot.
package game

import (
	"tarot/internal/coach"
	"tarot/internal/store"
	"tarot/internal/tarot"
)

// Config is how a match is set up (stored with the settings).
type Config = store.Config

// Human is the seat of the only human player.
const Human = 0

// Values of View.Awaiting: what the human must do, or "none" when the interface
// should call Advance.
const (
	AwaitNone     = "none"
	AwaitBid      = "bid"
	AwaitCall     = "call"
	AwaitDiscard  = "discard"
	AwaitAnnounce = "announce"
	AwaitPlay     = "play"
	AwaitNextDeal = "nextDeal"
	AwaitGameOver = "gameOver"
)

// Phases added to those of tarot.Phase.
const (
	phaseNone      = "none"      // no card dealt yet
	phaseCancelled = "cancelled" // petit sec, or everybody passed
	phaseMatchOver = "matchOver"
)

// SeatView is one player around the table.
type SeatView struct {
	Seat      int     `json:"seat"`
	Name      string  `json:"name"`      // character id, "" for the human
	Character string  `json:"character"` // character id, "you" for the human
	IsHuman   bool    `json:"isHuman"`
	CardCount int     `json:"cardCount"`
	Bid       *string `json:"bid"`
	Role      string  `json:"role"` // unknown, taker, partner, defender
	Tricks    int     `json:"tricks"`
	Score     int     `json:"score"`
	Poignee   string  `json:"poignee"`
}

// DiscardView tells the human taker what may be put aside.
type DiscardView struct {
	Count   int          `json:"count"`
	Allowed []tarot.Card `json:"allowed"`
}

// ContractView is the winning bid, and how far the attack has gone: the oudlers
// that it has won and lost in the finished tricks, and the points that it needs
// for now. While the partner is unknown, only what the taker has won counts.
type ContractView struct {
	Bid        string       `json:"bid"`
	Taker      int          `json:"taker"`
	Called     *tarot.Card  `json:"called"`
	Chelem     bool         `json:"chelem"`
	Multiplier int          `json:"multiplier"`
	Won        []tarot.Card `json:"won"`
	Lost       []tarot.Card `json:"lost"`
	Target     tarot.Half   `json:"target"`
}

// DogView is the dog: its cards only once they have been shown to everybody.
type DogView struct {
	Count    int          `json:"count"`
	Cards    []tarot.Card `json:"cards"`
	Location string       `json:"location"` // table, taker, defence, none
}

// TrickView is the trick on the table.
type TrickView struct {
	Number  int          `json:"number"`
	Total   int          `json:"total"`
	Leader  int          `json:"leader"`
	Plays   []tarot.Play `json:"plays"`
	Winning int          `json:"winning"`
}

// LastTrickView is the last trick that was collected.
type LastTrickView struct {
	Leader int          `json:"leader"`
	Plays  []tarot.Play `json:"plays"`
	Winner int          `json:"winner"`
}

// CoachView is the running count shown in the learning mode. The points are
// zero while the human does not know who plays with whom (SidesKnown false).
type CoachView struct {
	SidesKnown    bool         `json:"sidesKnown"`
	AttackPoints  tarot.Half   `json:"attackPoints"`
	DefencePoints tarot.Half   `json:"defencePoints"`
	AttackOudlers int          `json:"attackOudlers"`
	Target        tarot.Half   `json:"target"`
	TrumpsSeen    []tarot.Card `json:"trumpsSeen"`
}

// HistoryEntry is one scored deal of the match.
type HistoryEntry struct {
	Deal     int    `json:"deal"`
	Contract string `json:"contract"`
	Taker    int    `json:"taker"`
	Made     bool   `json:"made"`
	Scores   []int  `json:"scores"`
}

// View is everything the interface may show. It never holds a hidden card.
type View struct {
	GameID      string         `json:"gameId"`
	Config      Config         `json:"config"`
	Version     int            `json:"version"`
	DealNumber  int            `json:"dealNumber"`
	Phase       string         `json:"phase"`
	Awaiting    string         `json:"awaiting"`
	Dealer      int            `json:"dealer"`
	Turn        int            `json:"turn"`
	Taker       int            `json:"taker"`
	Partner     int            `json:"partner"`
	IAmPartner  bool           `json:"iAmPartner"`
	Seats       []SeatView     `json:"seats"`
	Hand        []tarot.Card   `json:"hand"`
	LegalCards  []tarot.Card   `json:"legalCards"`
	Blocked     *string        `json:"blockedReason"`
	LegalBids   []string       `json:"legalBids"`
	Callable    []tarot.Card   `json:"callable"`
	Discard     *DiscardView   `json:"discard"`
	Poignees    []string       `json:"poignees"`
	Contract    *ContractView  `json:"contract"`
	Dog         DogView        `json:"dog"`
	Trick       TrickView      `json:"trick"`
	LastTrick   *LastTrickView `json:"lastTrick"`
	Coach       *CoachView     `json:"coach"`
	Result      *tarot.Result  `json:"result"`
	HistoryList []HistoryEntry `json:"history"`
}

// Update is the answer to every action: what happened, then the new state.
type Update struct {
	Error    string          `json:"error"`
	Unsaved  bool            `json:"unsaved"` // the game or the statistics cannot be saved now
	Events   []Event         `json:"events"`
	View     View            `json:"view"`
	Feedback *coach.Feedback `json:"feedback"`
}
