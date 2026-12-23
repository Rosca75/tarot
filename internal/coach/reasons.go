package coach

import (
	"cmp"
	"slices"
	"strings"

	"tarot/internal/tarot"
)

// catalogue lists every reason the coach can give, with the names of its
// parameters. The texts are in static/js/i18n/<language>/coach.js, under
// coach.reason.<code>. A test checks that nothing is missing on either side.
//
// Parameters are ready for JSON:
//
//	card, best, lost  a card id ("H14", "T1", "EX"); best is a better choice, or the
//	                  card to keep; lost is the one the player should not have used
//	suit              "S", "H", "D" or "C"; suits is a list of them
//	player            a seat number, never the human's own
//	bid               "petite", "garde", "gardeSans" or "gardeContre"
//	n, points, ...    whole numbers
//
// Reasons about a card say "this card": they always come with the advised action,
// or with the action that is praised. Those of the last two groups are said after a
// mistake: they speak of what the player did.
var catalogue = map[string]string{
	// Playing: what the rules impose.
	"onlyCard":     "",     // one legal card
	"mustFollow":   "suit", // has the suit led
	"mustTrump":    "suit", // no longer has it, but has trumps
	"mustGoOver":   "n",    // a trump is on the table and can be beaten
	"cannotGoOver": "n",    // ... or cannot: any trump will do
	"freeDiscard":  "suit", // neither the suit nor trumps: any card
	"simulated":    "",     // no principle to quote: it did best in the simulations

	// Playing: winning a trick.
	"winsSure":    "",       // nobody can beat this card any more
	"lastWins":    "",       // the same, because the player is the last to play
	"higherGone":  "card",   // this trump is now the highest in play
	"trumpsGone":  "suit",   // no trump left in front, highest card of its suit
	"masterSuit":  "suit",   // highest card of its suit: only a trump beats it
	"cashEarly":   "suit",   // the same as a lead, while everybody still has that suit
	"takePoints":  "points", // the table holds at least that many points
	"cheapWinner": "best",   // smallest card that wins for sure; keep the other one
	"cheapRuff":   "best",   // smallest trump that takes the lead; keep the other one
	"noOverruff":  "player", // a lower trump could be beaten by that player, not this one
	"catchPetit":  "player", // an opponent's Petit is on the table
	"savePetit":   "player", // a partner's Petit is on the table
	"petitHome":   "",       // the trick is ours: the Petit is safe in it
	"keepPetit":   "",       // the Petit could be lost here: play another trump
	"petitChance": "",       // last tricks: the Petit is in danger wherever it goes

	// Playing: helping a partner, giving nothing away.
	"feedSure":      "player",      // a partner has won this trick for sure: points
	"feedLikely":    "player",      // a partner is winning, an opponent has yet to play
	"letPartner":    "player",      // a partner plays later and may take the trick: small card
	"giveLittle":    "player",      // an opponent has won it for sure: smallest card
	"riskLittle":    "",            // the trick is not decided: a worthless card
	"nothingToGive": "",            // the same, with worthless cards only
	"cheapestLoss":  "player",      // the same, when even the cheapest card is worth something
	"keepHigh":      "best player", // that player could beat your high card: keep it
	"excuseSaves":   "card",        // the Excuse spares a good card on a lost trick
	"cannotBeat":    "card",        // no legal card beats the best one on the table
	"excuseTrump":   "card",        // the Excuse spares a high trump
	"excuseNow":     "",            // two tricks left: it would be lost in the last one
	"excuseFree":    "",            // it costs nothing: it comes back
	"excuseLead":    "",            // leading it: the next player sets the suit

	// Playing: choosing what to lead.
	"huntPetit":   "",            // a master trump may catch the Petit
	"drawTrumps":  "n",           // n trumps not seen yet: make them fall
	"helpTrumps":  "",            // the partner leads trumps for the taker
	"forceTaker":  "suit",        // the taker has none left: must ruff
	"returnSuit":  "suit player", // a partner opened that suit
	"longSuit":    "suit n",      // taker's side: long suit, its last cards will win
	"leadLong":    "suit n",      // defender: the taker will soon have to ruff
	"voidSoon":    "suit",        // last card of the suit: ruffs next time
	"keepHonours": "suit best",   // start small, keep the high card behind
	"smallLead":   "",            // a worthless card: little to lose

	// Bidding: the elements of the hand.
	"noOudler":      "points",         // points to reach with no oudler
	"oneOudler":     "points",         //
	"twoOudlers":    "points",         //
	"threeOudlers":  "points",         //
	"manyTrumps":    "trumps average", // clearly more than an equal share
	"averageTrumps": "trumps average", //
	"fewTrumps":     "trumps average", //
	"highTrumps":    "n",              // trumps from 15 to 21, two or more
	"kings":         "n",              // two or more
	"noKing":        "",               //
	"bidVoid":       "suit",           // no card of that suit and enough trumps
	"alreadyBid":    "player bid",     // one would have to bid higher
	"chance":        "bid percent",    // after that bid, how often the player's side wins
	"chanceNone":    "bid",            // the same when it is less than 5 times out of 100
	"evenChance":    "bid percent",    // about one chance in two, at the lowest stake
	"couldDare":     "bid",            // after a Garde: the hand could stand an even higher bid
	"skipDog":       "bid",            // strong enough to leave the dog hidden

	// Calling (five players).
	"callMissing": "card",      // somebody else has it (or the dog)
	"callQueen":   "card best", // the player holds the card just below
	"callSome":    "suit n",    // a few cards of that suit
	"callVoid":    "suit",      // none: the partner looks after that suit
	"callOwn":     "",          // playing alone on purpose
	"callLower":   "",          // all the kings are in hand

	// Discarding.
	"discardVoid":   "suit",   // no card left in that suit
	"discardVoids":  "suits",  // the same for several suits
	"discardSafe":   "card",   // a good card without its king, put in a safe place
	"discardPoints": "points", // points already won
	"keepMarriage":  "suit",   // king and queen kept together
	"keepLong":      "suit n", // long suit kept
	"discardSmall":  "",       // cards that would win nothing
	"discardTrumps": "",       // not enough other cards

	// Slam.
	"slamLikely":   "percent", //
	"slamUnlikely": "percent", //
	"slamNever":    "",        // not once in the simulations
	"slamStakes":   "",        // +400 or -200

	// After a mistake: what the principle was.
	"excuseLate":    "",                 // the Excuse is now lost in the last trick
	"excuseWasted":  "",                 // a small card would have done
	"excuseLed":     "",                 // leading it helps nobody
	"petitRisked":   "",                 // the Petit was played where it could be taken
	"petitMissed":   "best",             // the Petit was there to be caught
	"gavePoints":    "lost player",      // a good card on a trick already lost
	"gaveMaster":    "lost player card", // a good card on a trick that only a ruff can take back
	"exposed":       "lost player",      // a good card that a later player could beat
	"ruffedLead":    "suit player",      // a good card led to a player who ruffs
	"trumpTooHigh":  "best",             // a smaller trump did the same
	"feedMissed":    "best",             // the trick was ours: it deserved points
	"winMissed":     "best points",      // the trick could be won for sure
	"trumpLead":     "",                 // a defender led trumps
	"calledOwn":     "card",             // alone against four
	"voidMissed":    "suit",             // another discard emptied that suit
	"queenKept":     "card",             // a queen in danger stayed in hand
	"marriageSplit": "suit",             // the queen was thrown, the king stays alone
	"slamTooBold":   "percent",          // a slam was announced without the hand for it
	"overbid":       "bid percent",      // that contract seldom succeeds

	// After a mistake: what it costs.
	"cost": "points", // average loss, in points of the score
}

// idea is a reason with its weight: how much it teaches in this situation. From 0.5
// (a rule to remember) to 3 (the whole point of the move).
type idea struct {
	Reason
	weight float64
}

// say builds an idea. params are names and values in turn.
func say(code string, weight float64, params ...any) idea {
	m := make(map[string]any, len(params)/2)
	for i := 0; i+1 < len(params); i += 2 {
		m[params[i].(string)] = plain(params[i+1])
	}
	return idea{Reason{Code: code, Params: m}, weight}
}

// plain turns a parameter into something JSON and the interface understand.
func plain(v any) any {
	switch v := v.(type) {
	case tarot.Card:
		return v.String()
	case tarot.Suit:
		return v.String()
	case tarot.Bid:
		return v.String()
	case []tarot.Suit:
		list := make([]string, len(v))
		for i, s := range v {
			list[i] = s.String()
		}
		return list
	}
	return v
}

// paramNames lists the parameters of a code, in the catalogue.
func paramNames(code string) []string { return strings.Fields(catalogue[code]) }

// best sorts ideas, heaviest first, and keeps those worth saying: at most limit, and
// nothing trivial once two have been said.
func best(ideas []idea, limit int) []Reason {
	ideas = slices.Clone(ideas)
	slices.SortStableFunc(ideas, func(a, b idea) int { return cmp.Compare(b.weight, a.weight) })
	list := []Reason{}
	for _, i := range ideas {
		if len(list) == limit || len(list) >= 2 && i.weight < 1 {
			break
		}
		if !slices.ContainsFunc(list, func(r Reason) bool { return r.Code == i.Code }) {
			list = append(list, i.Reason) // two marriages, for instance: speak of one
		}
	}
	return list
}

// strength is how well a list of ideas explains an action: the two best count.
func strength(ideas []idea) float64 {
	first, second := 0.0, 0.0
	for _, i := range ideas {
		if i.weight > first {
			first, second = i.weight, first
		} else if i.weight > second {
			second = i.weight
		}
	}
	return first + second/2
}
