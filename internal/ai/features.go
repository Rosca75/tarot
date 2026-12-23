package ai

import "tarot/internal/tarot"

// The policy judges a card by adding up small arguments for and against it, the
// features. Each one has a weight (weights.json) that depends on the role of the
// player and on the kind of move. Probabilities go from 0 to 1 and points are
// divided by 10, so that all the features have a comparable size.
const (
	fTrickWon    = iota // chance that my side wins × points on the table
	fGiven              // chance that my side wins × value of the card
	fLost               // chance that they win × value of the card
	fMine               // chance that I win the trick myself, and so lead next
	fKing               // the card is a king
	fQueen              // a queen
	fKnight             // a knight
	fJack               // a jack
	fMaster             // a court card that nothing can beat in its suit
	fMasterEarly        // the same, times the share of the suit still out
	fLength             // cards left in the suit after this one
	fNewVoid            // last card of the suit, and I have trumps
	fNewVoidDry         // last card of the suit, and I have no trump
	fUnguard            // leaves a queen, knight or jack with one card less to protect it
	fPetitSafe          // the Petit, times the chance that my side wins
	fPetitLost          // the Petit, times the chance that they win
	fPetitEarly         // the Petit, times the share of tricks left
	fTwentyOne          // the 21
	fTrumpRank          // number of the trump
	fTrumpBoss          // no higher trump is out
	fTrumpWaste         // distance above the lowest trump I could play
	fTrumpCount         // plays a trump: how many I have left compared to them
	fExcuse             // the Excuse
	fExcuseLate         // the Excuse when few tricks are left
	fExcuseCost         // the Excuse: points I would lose by following instead
	fFeed               // value of the card, when the taker is winning
	fLastTrick          // rank of the card near the end: keep what wins
	fLowTrump           // a trump below 7
	fSure               // value of the card, when my side is practically sure to win
	fDoomed             // value of a court card alone in its suit that a higher one can catch
	fLateWorth          // value of the card, times the share of tricks already played
	fMasterGiven        // a master, times the chance that my side wins this trick anyway
	fTrumpEarly         // number of the trump, times the share of tricks left
	// The arguments below only concern the first card of a trick.
	fLeadTrump       // opens with a trump
	fLeadTrumpStrong // trumps, when I have more than a third of those left
	fLeadTrumpHunt   // the same with the highest one, while the Petit is in another hand
	fLeadTrumpPetit  // trumps while I hold the Petit
	fLeadTrumpKings  // trumps, times the masters I have to protect from ruffs
	fLeadLong        // length of the suit in my hand
	fLeadOpened      // the suit was already led
	fLeadFriend      // a partner opened the suit
	fLeadFoe         // an opponent opened the suit
	fLeadFoeVoid     // chance that some opponent ruffs
	fLeadFriendVoid  // chance that a partner ruffs or wins
	fLeadTakerVoid   // the taker has none: makes them spend a trump
	fLeadTakerLast   // the taker plays last in this trick
	fLeadTakerNext   // the taker plays right after me
	fLeadCalled      // suit of the called card, still hidden
	fLeadOut         // cards of the suit in the other hands
	fLeadUnderKing   // small card of a suit where I have the king
	fLeadUnderQueen  // small card of a suit where I have the queen, not the king
	fLeadHonourOut   // court cards of the suit still in the other hands
	fLeadTrumpEarly  // trumps, times the share of tricks left
	fLeadTwice       // the suit was already led twice
	fLeadTakerKing   // suit where the taker is known to hold a court card
	fLeadTrumpMore   // trumps: how many more I have than the longest of the others, probably
	fLeadTrumpBoss   // trumps: share of the rounds needed to take all of theirs that I can win
	fLeadTrumpPlan   // the same, times the long cards I could cash afterwards
	fLeadTrumpUseful // trumps, while the others still have some
	fLeadSpare       // cards of the suit that will be left when nobody else has any
	fLeadSpareRuff   // the same, while the others have trumps
	fLeadCash        // a master that nobody can ruff
	featureCount
)

// features is the list of arguments about one card.
type features [featureCount]float32

// bit gives 1 for true and 0 for false.
func bit(b bool) float32 {
	if b {
		return 1
	}
	return 0
}

// describe fills the features of one legal card.
func (v *view) describe(c tarot.Card, f *features) {
	*f = features{}
	ours, mine := v.chances(c)
	worth := float32(c.Value()) / 20
	f[fTrickWon] = ours * float32(v.table.points) / 20
	f[fGiven], f[fLost] = ours*worth, (1-ours)*worth
	f[fMine] = mine
	if v.table.winner == v.taker {
		f[fFeed] = worth
	}
	if ours > 0.97 {
		f[fSure] = worth
	}
	early := float32(v.left) / float32(tarot.Rules{Players: v.players}.HandSize())
	f[fLateWorth] = worth * (1 - early)
	switch {
	case c == tarot.Excuse:
		f[fExcuse] = 1
		f[fExcuseLate] = max(0, 1-float32(v.left-1)/5)
		f[fExcuseCost] = (1 - ours) * v.cheapest()
	case c.IsTrump():
		v.describeTrump(c, f, ours, early)
	default:
		v.describePlain(c, f, ours)
	}
	if v.table.led == tarot.ExcuseSuit && c != tarot.Excuse {
		v.describeLead(c, f, early)
	}
}

// cheapest is the value of the least valuable card I could play, Excuse aside.
func (v *view) cheapest() float32 {
	least := tarot.Half(9)
	for rest := v.legal.Minus(tarot.SetOf(tarot.Excuse)); !rest.IsEmpty(); {
		least = min(least, rest.Pop().Value())
	}
	return float32(least) / 20
}

// describeTrump gives the arguments specific to trumps.
func (v *view) describeTrump(c tarot.Card, f *features, ours, early float32) {
	mine := v.hand.OfSuit(tarot.Trumps)
	rank := float32(c.Rank()) / 21
	f[fTrumpRank], f[fTrumpEarly] = rank, rank*early
	f[fTrumpBoss] = bit(v.above(c) == 0)
	f[fTrumpWaste] = float32(c.Rank()-v.legal.OfSuit(tarot.Trumps).Lowest().Rank()) / 21
	f[fTrumpCount] = float32(mine.Len()-1) / float32(mine.Len()+v.suitOut[tarot.Trumps])
	f[fTwentyOne] = bit(c == tarot.TwentyOne)
	f[fLowTrump] = bit(c.Rank() < 7)
	if c == tarot.Petit {
		f[fPetitSafe], f[fPetitLost], f[fPetitEarly] = ours, 1-ours, early
	}
	if v.left <= 4 {
		f[fLastTrick] = rank
	}
}

// describePlain gives the arguments specific to the four suits.
func (v *view) describePlain(c tarot.Card, f *features, ours float32) {
	suit := v.hand.OfSuit(c.Suit())
	rank := c.Rank()
	f[fKing], f[fQueen] = bit(rank == tarot.King), bit(rank == tarot.Queen)
	f[fKnight], f[fJack] = bit(rank == tarot.Knight), bit(rank == tarot.Jack)
	if rank >= tarot.Jack && v.above(c) == 0 {
		f[fMaster], f[fMasterGiven] = 1, ours
		f[fMasterEarly] = float32(v.suitOut[c.Suit()]) / 14
	}
	rest := suit.Len() - 1
	f[fLength] = float32(rest) / 5
	if rest == 0 {
		hasTrump := bit(!v.hand.OfSuit(tarot.Trumps).IsEmpty())
		f[fNewVoid], f[fNewVoidDry] = hasTrump, 1-hasTrump
		if rank >= tarot.Jack && f[fMaster] == 0 {
			f[fDoomed] = float32(c.Value()) / 20
		}
	}
	if top := suit.Highest(); top != c && top.Rank() >= tarot.Jack && v.above(top) >= rest {
		f[fUnguard] = float32(top.Value()) / 20
	}
	if v.left <= 4 {
		f[fLastTrick] = float32(rank) / 14
	}
}

// describeLead gives the arguments about the suit chosen to open a trick.
func (v *view) describeLead(c tarot.Card, f *features, early float32) {
	suit := c.Suit()
	f[fLeadTakerLast] = bit(v.laterCount > 0 && v.later[v.laterCount-1] == v.taker)
	f[fLeadTakerNext] = bit(v.laterCount > 0 && v.later[0] == v.taker)
	if suit == tarot.Trumps {
		mine := v.hand.OfSuit(suit).Len()
		f[fLeadTakerLast], f[fLeadTakerNext] = 0, 0
		f[fLeadTrump], f[fLeadTrumpEarly] = 1, early
		f[fLeadTrumpStrong] = 4 * max(0, float32(mine)/float32(mine+v.suitOut[suit])-0.35)
		if v.unseen.Has(tarot.Petit) && v.above(c) == 0 {
			f[fLeadTrumpHunt] = f[fLeadTrumpStrong]
		}
		f[fLeadTrumpPetit] = bit(v.hand.Has(tarot.Petit))
		f[fLeadTrumpKings] = v.masters() / 4
		v.describeDrawing(mine, f)
		return
	}
	held := v.hand.OfSuit(suit)
	f[fLeadLong] = float32(held.Len()) / 6
	f[fLeadOut] = float32(v.suitOut[suit]) / 14
	f[fLeadCalled] = bit(suit == v.called.Suit() && !v.mem.called && v.players == 5)
	if v.mem.opened[suit] > 0 {
		f[fLeadOpened], f[fLeadTwice] = 1, bit(v.mem.opened[suit] > 1)
		f[fLeadFriend] = v.friend[v.mem.opener[suit]]
		f[fLeadFoe] = 1 - f[fLeadFriend]
	}
	v.describeRuffs(suit, f)
	f[fLeadSpare] = v.spare(suit) / 5
	if v.suitOut[tarot.Trumps] > 0 {
		f[fLeadSpareRuff] = f[fLeadSpare]
	}
	f[fLeadCash] = f[fMaster] * (1 - f[fLeadFoeVoid])
	king, queen := tarot.NewCard(suit, tarot.King), tarot.NewCard(suit, tarot.Queen)
	small := c.Rank() < tarot.Jack
	f[fLeadTakerKing] = bit(!v.shown.OfSuit(suit).IsEmpty())
	f[fLeadUnderKing] = bit(small && held.Has(king))
	f[fLeadUnderQueen] = bit(small && held.Has(queen) && !held.Has(king))
	for r := tarot.Jack; r <= tarot.King; r++ {
		f[fLeadHonourOut] += bit(v.unseen.Has(tarot.NewCard(suit, r))) / 4
	}
}

// describeRuffs estimates who may ruff if a suit is led.
func (v *view) describeRuffs(suit tarot.Suit, f *features) {
	foe, friend := float32(1), float32(1) // chances that nobody ruffs
	for _, s := range v.later[:v.laterCount] {
		ruff := v.canBeat(s, tarot.NewCard(suit, tarot.King), suit, 0)
		foe *= 1 - ruff*(1-v.friend[s])
		friend *= 1 - ruff*v.friend[s]
		if s == v.taker && v.mem.isVoid(s, suit) {
			f[fLeadTakerVoid] = ruff
		}
	}
	f[fLeadFoeVoid], f[fLeadFriendVoid] = 1-foe, 1-friend
}

// masters counts the court cards of my hand that only a ruff can beat.
func (v *view) masters() float32 {
	n := float32(0)
	for s := tarot.Spades; s <= tarot.Clubs; s++ {
		if top := v.hand.OfSuit(s).Highest(); top != tarot.NoCard && top.Rank() >= tarot.Jack && v.above(top) == 0 {
			n++
		}
	}
	return n
}
