package tarot

import (
	"fmt"
	"math/rand/v2"
)

// BidEntry is one player's turn of bidding.
type BidEntry struct {
	Seat int `json:"seat"`
	Bid  Bid `json:"bid"`
}

// ShownPoignee is a handful declared by a player, with the cards shown.
type ShownPoignee struct {
	Seat  int     `json:"seat"`
	Level Poignee `json:"level"`
	Cards []Card  `json:"cards"`
}

// Deal is one complete hand of Tarot, from the cards dealt to the score. All
// its fields are private: the only way to change it is through the methods,
// which check the rules.
type Deal struct {
	rules  Rules
	dealer int
	dealt  [MaxPlayers]CardSet // hands as they were dealt, never modified
	hands  [MaxPlayers]CardSet // cards still held
	dog    CardSet             // the original dog, never modified

	phase     Phase
	turn      int // seat expected to act, -1 for nobody
	petitSec  int // seat whose lone Petit cancels the deal, or -1
	allPassed bool

	bids     []BidEntry
	taker    int // -1 until the bidding is over
	contract Bid
	called   Card // NoCard with 3 or 4 players
	partner  int  // secret partner, -1 if there is none
	// calledSeen becomes true when everybody knows where the called card is: seen
	// in the dog or on the table, or, once all hands are empty, in the hidden dog
	// for lack of any other place. From then on the sides are public.
	calledSeen bool

	discard  CardSet
	chelem   bool // the taker announced a slam
	poignees []ShownPoignee

	trick  Trick   // the trick on the table
	tricks []Trick // finished tricks
	result *Result
}

// NewDeal shuffles the deck and deals. The result may be a "petit sec" deal:
// check Cancelled. players must be 3, 4 or 5 (anything else is a programming
// error and panics).
func NewDeal(players, dealer int, rng *rand.Rand) *Deal {
	if players < 3 || players > MaxPlayers {
		panic(fmt.Sprintf("tarot: %d players", players))
	}
	deck := AllCards().Cards()
	rng.Shuffle(len(deck), func(i, j int) { deck[i], deck[j] = deck[j], deck[i] })

	r := Rules{Players: players}
	hands := make([][]Card, players)
	dog := deck[:r.DogSize()] // after a fair shuffle, any cards will do for the dog
	seat := (dealer + 1) % players
	for rest := deck[r.DogSize():]; len(rest) > 0; rest = rest[r.PacketSize():] {
		hands[seat] = append(hands[seat], rest[:r.PacketSize()]...)
		seat = (seat + 1) % players
	}
	d, err := NewDealFrom(players, dealer, hands, dog)
	if err != nil {
		panic(err) // impossible unless dealer is out of range
	}
	return d
}

// NewDealFrom starts a deal with chosen cards. It checks that the 78 cards are
// all there, once each, in the right numbers.
func NewDealFrom(players, dealer int, hands [][]Card, dog []Card) (*Deal, error) {
	r := Rules{Players: players}
	if players < 3 || players > MaxPlayers {
		return nil, fmt.Errorf("tarot: %d players, want 3 to 5", players)
	}
	if dealer < 0 || dealer >= players || len(hands) != players {
		return nil, fmt.Errorf("tarot: dealer %d and %d hands for %d players", dealer, len(hands), players)
	}
	d := &Deal{
		rules: r, dealer: dealer, dog: SetOf(dog...),
		phase: Bidding, turn: (dealer + 1) % players, petitSec: -1,
		taker: -1, called: NoCard, partner: -1,
		trick: Trick{Leader: -1, Winner: -1},
	}
	if len(dog) != r.DogSize() {
		return nil, fmt.Errorf("tarot: %d cards in the dog, want %d", len(dog), r.DogSize())
	}
	all := d.dog
	for seat, cards := range hands {
		if len(cards) != r.HandSize() {
			return nil, fmt.Errorf("tarot: seat %d has %d cards, want %d", seat, len(cards), r.HandSize())
		}
		d.dealt[seat] = SetOf(cards...)
		all = all.Union(d.dealt[seat])
	}
	if all != AllCards() { // the sizes are right, so this means a duplicate
		return nil, fmt.Errorf("tarot: the hands and the dog are not the 78 cards")
	}
	d.hands = d.dealt
	for seat := range players {
		if h := d.dealt[seat]; h.OfSuit(Trumps) == SetOf(Petit) && !h.Has(Excuse) {
			d.petitSec, d.turn = seat, -1
		}
	}
	return d, nil
}

// --- Reading the state. These methods see everything, hidden cards included:
// they are for the application, never for the computer players. ---

// Rules returns the sizes that go with the number of players.
func (d *Deal) Rules() Rules { return d.rules }

// Players returns 3, 4 or 5.
func (d *Deal) Players() int { return d.rules.Players }

// Dealer returns the seat that dealt.
func (d *Deal) Dealer() int { return d.dealer }

// Phase returns the moment of the deal. A cancelled deal, or one where
// everybody passed, stays in Bidding for ever with Turn() == -1.
func (d *Deal) Phase() Phase { return d.phase }

// Turn returns the seat that must act, or -1 when no player has to (trick to
// collect, deal over).
func (d *Deal) Turn() int { return d.turn }

// Cancelled is true when a player was dealt the Petit as only trump.
func (d *Deal) Cancelled() bool { return d.petitSec >= 0 }

// PetitSecSeat returns the player who cancelled the deal, or -1.
func (d *Deal) PetitSecSeat() int { return d.petitSec }

// AllPassed is true when nobody made a bid: the cards must be dealt again.
func (d *Deal) AllPassed() bool { return d.allPassed }

// Over is true when nothing more can happen: cancelled, all passed or scored.
func (d *Deal) Over() bool { return d.Cancelled() || d.allPassed || d.phase == Scored }

// Bids returns the bids made so far, in order.
func (d *Deal) Bids() []BidEntry { return append([]BidEntry{}, d.bids...) }

// Taker returns the seat of the taker, or -1 before the end of the bidding.
func (d *Deal) Taker() int { return d.taker }

// Contract returns the winning bid, or Pass before the end of the bidding.
func (d *Deal) Contract() Bid { return d.contract }

// CalledCard returns the card called with five players, or NoCard.
func (d *Deal) CalledCard() Card { return d.called }

// Partner returns the true partner of the taker, even if still secret, or -1.
func (d *Deal) Partner() int { return d.partner }

// SidesKnown is true when everybody knows who plays with whom: always with 3
// or 4 players once there is a taker, and once the called card is seen with 5.
func (d *Deal) SidesKnown() bool {
	return d.taker >= 0 && (d.Players() < 5 || d.calledSeen)
}

// Hand returns the cards a player still holds. While the taker chooses the
// discard, the dog is already part of the hand. Empty for a seat that does not
// exist (Turn() can be -1).
func (d *Deal) Hand(seat int) CardSet {
	if !d.hasSeat(seat) {
		return CardSet{}
	}
	return d.hands[seat]
}

// DealtHand returns the cards a player received at the start (empty for a seat
// that does not exist).
func (d *Deal) DealtHand(seat int) CardSet {
	if !d.hasSeat(seat) {
		return CardSet{}
	}
	return d.dealt[seat]
}

// hasSeat tells whether a seat exists with this number of players.
func (d *Deal) hasSeat(seat int) bool { return seat >= 0 && seat < d.Players() }

// Dog returns the original dog, hidden or not: check DogShown before showing it.
func (d *Deal) Dog() CardSet { return d.dog }

// DogShown is true once the dog has been turned face up.
func (d *Deal) DogShown() bool {
	return d.contract.ShowsDog() && d.phase != Bidding && d.phase != Calling
}

// DiscardPile returns the cards put aside by the taker (secret, except trumps).
func (d *Deal) DiscardPile() CardSet { return d.discard }

// DiscardedTrumps returns the discarded trumps, which everybody gets to see.
func (d *Deal) DiscardedTrumps() CardSet { return d.discard.OfSuit(Trumps) }

// ChelemAnnounced tells whether the taker announced a slam.
func (d *Deal) ChelemAnnounced() bool { return d.chelem }

// ShownPoignees returns a copy of the handfuls declared so far.
func (d *Deal) ShownPoignees() []ShownPoignee {
	list := append([]ShownPoignee{}, d.poignees...)
	for i := range list {
		list[i].Cards = append([]Card{}, list[i].Cards...)
	}
	return list
}

// CurrentTrick returns a copy of the trick on the table. Leader is -1 before
// the first trick; Winner is the seat winning so far, or -1. On the last trick
// it takes into account the Excuse that completes a slam, provided the sides are
// public: otherwise it would give away the partner.
func (d *Deal) CurrentTrick() Trick {
	t := copyTrick(d.trick)
	t.Winner = TrickWinner(t.Plays)
	if len(d.tricks) == d.rules.HandSize()-1 && d.SidesKnown() {
		won := d.tally(d.partner)
		t.Winner = won.winnerOf(t.Plays)
	}
	return t
}

// Tricks returns a copy of the finished tricks.
func (d *Deal) Tricks() []Trick { return copyTricks(d.tricks) }

// Result returns a copy of the score, or nil while the deal is not over.
func (d *Deal) Result() *Result {
	if d.result == nil {
		return nil
	}
	return d.result.clone()
}

// copyTrick duplicates a trick so that the caller cannot modify ours.
func copyTrick(t Trick) Trick {
	t.Plays = append([]Play{}, t.Plays...)
	return t
}

// copyTricks duplicates a list of tricks. All the cards go in one block of
// memory, which is faster than one per trick.
func copyTricks(tricks []Trick) []Trick {
	out := make([]Trick, len(tricks))
	if len(tricks) == 0 {
		return out
	}
	size := len(tricks[0].Plays)
	block := make([]Play, 0, size*len(tricks))
	for i, t := range tricks {
		block = append(block, t.Plays...)
		out[i] = t
		out[i].Plays = block[i*size : (i+1)*size : (i+1)*size]
	}
	return out
}
