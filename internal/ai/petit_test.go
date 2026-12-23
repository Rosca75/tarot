package ai

import (
	"testing"

	"tarot/internal/tarot"
)

// until plays a deal between players of one level, and stops when stop says so. It
// returns nil if that never happens.
func until(t *testing.T, seed uint64, n int, level Level, stop func(o *tarot.Observation) bool) (*tarot.Deal, []Player) {
	t.Helper()
	d := tarot.NewDeal(n, int(seed)%n, tarot.NewRand(seed))
	var players []Player
	for s := range n {
		players = append(players, New(level, tarot.NewRand(seed*10+uint64(s))))
	}
	for !d.Over() {
		if d.Phase() == tarot.Playing {
			if o := d.Observe(d.Turn()); stop(&o) {
				return d, players
			}
		}
		act(t, d, players)
	}
	return nil, nil
}

// leadsPetit is true when seat may, but must not, open a trick with the Petit.
func leadsPetit(o *tarot.Observation) bool {
	return len(o.Trick.Plays) == 0 && o.LegalCards.Has(tarot.Petit) && o.LegalCards.Len() > 4 &&
		o.Seat != o.Taker && !o.IAmPartner
}

// TestPetitIsNotLed: opening with the Petit gives it to the taker. Level 4 once
// thought it was safe, because the players it imagined did not take it.
func TestPetitIsNotLed(t *testing.T) {
	seen := 0
	for seed := uint64(100000); seen < 12; seed++ {
		d, _ := until(t, seed, 4, Espresso, leadsPetit)
		if d == nil {
			continue
		}
		seen++
		o := d.Observe(d.Turn())
		for level := CafeCreme; level <= Ristretto; level++ {
			if c, _ := NewWithBudget(level, tarot.NewRand(seed), Budget{Worlds: 64, Setup: 32}).Play(o); c == tarot.Petit {
				t.Errorf("seed %d, trick %d: level %d leads the Petit", seed, len(o.Tricks)+1, level)
			}
		}
	}
}

// TestLedPetitIsTaken: when a defender does open with the Petit, the taker takes it
// with a trump that nobody can beat, or with any winning trump if they play last.
func TestLedPetitIsTaken(t *testing.T) {
	for level, wanted := range map[Level]int{Noisette: 75, CafeCreme: 95, Espresso: 97} {
		for n := 3; n <= 5; n++ {
			chances, taken := 0, 0
			for seed := uint64(300000); seed < 300400; seed++ {
				d, players := until(t, seed, n, level, leadsPetit)
				if d == nil {
					continue
				}
				check(t, d.Play(d.Turn(), tarot.Petit, tarot.NoPoignee))
				for d.Phase() == tarot.Playing && d.Turn() != d.Taker() {
					act(t, d, players)
				}
				if d.Phase() != tarot.Playing {
					continue
				}
				o := d.Observe(d.Turn())
				m := recall(&o)
				v := seen(&o, &m)
				v.prepare()
				if best := o.LegalCards.OfSuit(tarot.Trumps).Highest(); best == tarot.NoCard || !sureWin(&v, best) {
					continue
				}
				chances++
				c, _ := players[d.Turn()].Play(o)
				if c.IsTrump() && sureWin(&v, c) {
					taken++
				}
			}
			if level > Noisette && n == 5 {
				wanted = 90 // the Petit may come from the secret partner
			}
			if chances < 10 || taken*100 < wanted*chances {
				t.Errorf("level %d, %d players: the taker takes only %d Petits out of %d", level, n, taken, chances)
			}
		}
	}
}

// sureWin is true if a card is certain to win the trick for its player.
func sureWin(v *view, c tarot.Card) bool {
	ours, _ := v.chances(c)
	return ours > 0.999
}

// passedOut counts the deals that nobody wants to play. The seat 0 always passes if
// it is shy, like many beginners.
func passedOut(t *testing.T, n int, level Level, deals int, shy bool) int {
	t.Helper()
	out := 0
	for seed := range uint64(deals) {
		d := tarot.NewDeal(n, int(seed)%n, tarot.NewRand(seed))
		for !d.Over() && d.Phase() == tarot.Bidding {
			bid := tarot.Pass
			if s := d.Turn(); s > 0 || !shy {
				bid = New(level, tarot.NewRand(seed*10+uint64(s))).Bid(d.Observe(s))
			}
			check(t, d.Bid(d.Turn(), bid))
		}
		if d.Taker() < 0 {
			out++
		}
	}
	return out
}

// TestFewDealsAreThrownAway: nobody likes to watch deals where everybody passes.
func TestFewDealsAreThrownAway(t *testing.T) {
	const deals = 1000
	for level := Noisette; level <= Espresso; level++ {
		for n := 3; n <= 5; n++ {
			usual, shy := passedOut(t, n, level, deals, false), passedOut(t, n, level, deals, true)
			if usual > deals*14/100 || shy > deals*28/100 {
				t.Errorf("level %d, %d players: %d deals passed out of %d, %d with a shy player", level, n, usual, deals, shy)
			}
		}
	}
}

// TestRareContracts: without the dog, one needs a giant hand. With 5 players, these
// bids were made in two deals out of five.
func TestRareContracts(t *testing.T) {
	for level := CafeCreme; level <= Espresso; level++ {
		sans, contre, played := 0, 0, 0
		for seed := range uint64(1500) {
			d := tarot.NewDeal(5, int(seed)%5, tarot.NewRand(seed))
			for !d.Over() && d.Phase() == tarot.Bidding {
				s := d.Turn()
				check(t, d.Bid(s, New(level, tarot.NewRand(seed*10+uint64(s))).Bid(d.Observe(s))))
			}
			switch d.Contract() {
			case tarot.GardeSans:
				sans++
			case tarot.GardeContre:
				contre++
			}
			if d.Taker() >= 0 {
				played++
			}
		}
		if sans*100 > 22*played || contre*100 > played {
			t.Errorf("level %d: %d Garde sans and %d Garde contre in %d contracts", level, sans, contre, played)
		}
	}
}
