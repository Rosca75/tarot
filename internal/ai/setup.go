package ai

import "tarot/internal/tarot"

// This file plays the steps between the deal and the first card in the
// simulations: the end of the bidding, the call and the discard.

// auction finishes the bidding of an imagined deal after one more bid by the
// observer, everybody else following the usual ladder. taker is -1 if all pass.
//
// In half of the worlds the others stay silent. Without that, level 4 bid a Petite
// on poor hands, counting on somebody to bid higher or fearing what they would
// do if it passed; at a timid table it was left with a bad contract.
func auction(o *tarot.Observation, w *world, mine tarot.Bid) (taker int, contract tarot.Bid) {
	taker, contract = -1, tarot.Pass
	for _, e := range o.Bids {
		if e.Bid > contract {
			taker, contract = e.Seat, e.Bid
		}
	}
	seat := o.Seat
	silent := w[hiddenPile].Lowest()%2 == 0
	for i := len(o.Bids); i < o.Players && contract < tarot.GardeContre; i++ {
		bid := mine
		if seat != o.Seat && silent {
			bid = tarot.Pass
		} else if seat != o.Seat {
			bid = usual[o.Players-3].bidFrom(w[seat], o.Players, contract, 0)
		}
		if bid > contract {
			taker, contract = seat, bid
		}
		seat = (seat + 1) % o.Players
	}
	return taker, contract
}

// usualBid is what level 3 says.
func usualBid(o *tarot.Observation) tarot.Bid {
	above := tarot.Pass
	for _, b := range o.Bids {
		above = max(above, b.Bid)
	}
	return usual[o.Players-3].bidFrom(o.Hand, o.Players, above, 0)
}

// open carries out the call and the discard, and returns the deal ready to be
// played. called is NoCard to let the taker choose.
func open(players, dealer int, w *world, taker int, bid tarot.Bid, called tarot.Card, keep *handWeights) tarot.SimSetup {
	dog := w[hiddenPile]
	s := tarot.SimSetup{
		Players: players, Leader: (dealer + 1) % players, Taker: taker, Partner: -1,
		Bid: bid, Called: called, Pile: dog,
	}
	copy(s.Hands[:], w[:players])
	if players == 5 {
		if called == tarot.NoCard {
			s.Called = callFrom(s.Hands[taker], callable(s.Hands[taker]))
		}
		for seat := range players {
			if seat != taker && s.Hands[seat].Has(s.Called) {
				s.Partner = seat
			}
		}
	}
	if bid.ShowsDog() {
		hand := s.Hands[taker].Union(dog)
		s.Pile = discardOf(hand, players, keep)
		s.Hands[taker] = hand.Minus(s.Pile)
	}
	return s
}

// fourOf returns the four cards of a rank.
func fourOf(rank int) (four tarot.CardSet) {
	for s := tarot.Spades; s <= tarot.Clubs; s++ {
		four.Add(tarot.NewCard(s, rank))
	}
	return four
}

// callable returns the cards a hand may call: the kings, or the queens for a
// player who has the four kings, and so on.
func callable(hand tarot.CardSet) tarot.CardSet {
	rank := tarot.King
	for rank > tarot.Jack && hand.Contains(fourOf(rank)) {
		rank--
	}
	return fourOf(rank)
}

// discardOf chooses the discard from a hand that includes the dog.
func discardOf(hand tarot.CardSet, players int, keep *handWeights) tarot.CardSet {
	ordinary := hand.Minus(tarot.SuitCards(tarot.Trumps)).Minus(tarot.SetOf(tarot.Excuse)).Minus(fourOf(tarot.King))
	o := tarot.Observation{Players: players, Hand: hand, DiscardChoices: ordinary}
	o.DiscardCount = o.Rules().DogSize()
	if missing := o.DiscardCount - ordinary.Len(); missing > 0 {
		o.TrumpsToDiscard = missing
		o.DiscardChoices = ordinary.Union(hand.OfSuit(tarot.Trumps).Minus(tarot.SetOf(tarot.Petit, tarot.TwentyOne)))
	}
	return bestDiscard(&o, keep, tarot.CardSet{})
}
