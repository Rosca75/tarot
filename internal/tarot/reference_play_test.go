package tarot

import (
	"os"
	"slices"
	"strconv"
	"testing"
)

// choose picks one legal card. The styles make rare endings frequent: 1 keeps
// the Excuse, 2 keeps the Petit and the Excuse, 3 plays for an attack slam.
func (r *refRun) choose(seat int, legal []string) string {
	keep := func(cards ...string) []string {
		if rest := refWithout(legal, cards...); len(rest) > 0 {
			return rest
		}
		return legal
	}
	switch r.style {
	case 1:
		legal = keep("EX")
	case 2:
		legal = keep("EX", "T1")
	case 3:
		legal = keep("EX", "T1")
		strength := func(c string) int {
			if refSuit(c) == "T" {
				return 100 + refRank(c)
			}
			return refRank(c)
		}
		best := slices.SortedFunc(slices.Values(legal), func(a, b string) int { return strength(b) - strength(a) })
		if r.g.attack(seat) {
			return best[0]
		}
		return best[len(best)-1]
	}
	return legal[r.rng.IntN(len(legal))]
}

// play goes through all the tricks. At a random moment a Sim is started with the
// true cards, and must then agree to the end.
func (r *refRun) play() {
	d, g := r.d, r.g
	leader := (g.dealer + 1) % g.n
	if g.slam {
		leader = g.taker
	}
	fork := r.rng.IntN(g.handSize() * g.n)
	for len(g.tricks) < g.handSize() {
		var trick []refPlay
		for i := range g.n {
			if len(g.tricks)*g.n+i == fork {
				r.startSim()
			}
			trick = append(trick, r.playCard((leader+i)%g.n, trick))
		}
		r.same("phase", d.Phase(), TrickDone)
		r.observations(trick)
		winner := g.trickWinner(trick)
		r.same("winner on the table", d.CurrentTrick().Winner, winner)
		res, err := d.CollectTrick()
		r.accepted("collect", err)
		r.same("winner", res.Winner, winner)
		if r.sim != nil {
			r.same("sim winner", r.simWon, winner)
		}
		if winner != refWinner(trick) {
			r.seen["trick won by the Excuse"]++
		}
		g.tricks, g.winners = append(g.tricks, trick), append(g.winners, winner)
		leader = winner
	}
	r.same("phase", d.Phase(), Scored)
	r.observations(nil)
	r.same("sim done", r.sim.Done(), true)
	if fork >= g.n { // otherwise a handful may have been shown after the fork
		for seat, score := range g.score().scores {
			r.same("sim score", r.sim.Score(seat), score)
		}
	}
}

// playCard checks everything about one turn, then plays a legal card.
func (r *refRun) playCard(seat int, trick []refPlay) refPlay {
	d, g := r.d, r.g
	r.same("phase", d.Phase(), Playing)
	r.same("player", d.Turn(), seat)
	r.observations(trick)
	ban := ""
	if g.n == 5 && len(g.tricks) == 0 && len(trick) == 0 {
		ban = g.called
	}
	legal := refLegal(g.hands[seat], trick, ban)
	r.same("legal cards", refNames(d.LegalCards()), refSorted(legal))
	r.same("blocked cards", len(d.BlockedCards()), len(g.hands[seat])-len(legal))
	for _, c := range refWithout(refAll, legal...) {
		r.refused("play "+c, d.Play(seat, refCard(c), ""))
	}
	r.refused("out of turn", d.Play((seat+1)%g.n, refCard(r.choose(seat, legal)), ""))
	level := r.handful(seat)
	c := r.choose(seat, legal)
	r.accepted("play "+c, d.Play(seat, refCard(c), level))
	if level != "" {
		r.handfulShown(g.hands[seat])
	}
	if r.sim != nil {
		r.same("sim player", r.sim.Turn(), seat)
		r.same("sim legal cards", refNames(r.sim.Legal().Cards()), refSorted(legal))
		r.simWon = r.sim.Play(refCard(c))
	}
	g.hands[seat] = refWithout(g.hands[seat], c)
	return refPlay{seat, c}
}

// observations compares what every seat is told with what it may know.
func (r *refRun) observations(trick []refPlay) {
	g := r.g
	all := slices.Concat(slices.Concat(g.tricks...), trick)
	played := slices.ContainsFunc(all, func(p refPlay) bool { return p.card == g.called })
	public := g.n < 5 || g.bid <= 2 && slices.Contains(g.dog, g.called) || played ||
		len(all) == g.n*g.handSize() // all is played: if still unseen, it was in the dog
	r.same("sides known", r.d.SidesKnown(), public)
	for seat := range g.n {
		o := r.d.Observe(seat)
		r.same("own hand", refNames(o.Hand.Cards()), refSorted(g.hands[seat]))
		own := slices.Contains(g.dealt[seat], g.called)
		partner := -1
		if public || own {
			partner = g.partner
		}
		r.same("known partner", o.Partner, partner)
		r.same("i am partner", o.IAmPartner, seat == g.partner)
		r.same("taker alone", o.TakerAlone, g.partner < 0 && (public || own))
		dog, discard := []string(nil), []string(nil)
		if g.bid <= 2 {
			dog = g.dog
			if seat == g.taker {
				discard = g.discard
			}
		}
		r.same("dog", refNames(o.Dog.Cards()), refSorted(dog))
		r.same("own discard", refNames(o.Discard.Cards()), refSorted(discard))
		if r.d.Turn() != seat {
			idle := o.LegalCards.IsEmpty() && o.LegalBids == nil && o.Callable == nil && o.AvailablePoignees == nil &&
				o.DiscardCount+o.DiscardChoices.Len()+o.TrumpsToDiscard == 0
			r.same("nothing offered out of turn", idle, true)
		}
		r.sameTricks(o, trick)
		r.constraints(o)
		r.same("shown trumps", refNames(o.DiscardedTrumps.Cards()), refSorted(refOfSuit(g.discard, "T")))
	}
}

// sameTricks compares the public history, and the points counted from it.
func (r *refRun) sameTricks(o Observation, trick []refPlay) {
	flat := func(plays []Play) (out []refPlay) {
		for _, p := range plays {
			out = append(out, refPlay{p.Seat, p.Card.String()})
		}
		return out
	}
	r.same("number of tricks", len(o.Tricks), len(r.g.tricks))
	for i, t := range o.Tricks {
		r.same("old trick", slices.Equal(flat(t.Plays), r.g.tricks[i]) && t.Winner == r.g.winners[i], true)
	}
	if o.Phase != Scored {
		r.same("trick", slices.Equal(flat(o.Trick.Plays), trick), true)
	} else if o.Seat == r.g.taker && r.g.bid <= 2 {
		// The taker saw every card of the attack: the count is the real one.
		attack, _, oudlers := o.VisiblePoints()
		want := r.g.score()
		r.same("points seen by the taker", int(attack), want.points)
		r.same("oudlers seen by the taker", oudlers.Len(), len(want.oudlers))
	}
}

// constraints checks that no deduction contradicts the real cards.
func (r *refRun) constraints(o Observation) {
	c := o.Constraints()
	hidden := r.g.discard
	if r.g.bid >= 3 {
		hidden = r.g.dog
	}
	if o.Seat == r.g.taker {
		hidden = refWithout(hidden, refNamesOf(o.Discard)...)
	}
	secret := SetOf(refCards(hidden)...).Minus(o.DiscardedTrumps)
	r.same("hidden count", c.HiddenCount, secret.Len())
	r.same("hidden cards possible", c.HiddenCan.Contains(secret), true)
	for seat, hand := range r.g.hands {
		real, f := SetOf(refCards(hand)...), c.Seats[seat]
		r.same("count", f.Count, len(hand))
		r.same("must", real.Contains(f.Must), true)
		r.same("can", f.Can.Contains(real), true)
		for suit, letter := range []string{"S", "H", "D", "C", "T"} {
			if f.Void[suit] {
				r.same("void", len(refOfSuit(hand, letter)), 0)
			}
		}
		for _, t := range refOfSuit(hand, "T") {
			r.same("highest trump", refRank(t) <= f.MaxTrump, true)
		}
	}
}

func refNamesOf(s CardSet) (names []string) {
	for _, c := range s.Cards() {
		names = append(names, c.String())
	}
	return names
}

// startSim forks a simulation with the true cards; it must end like the deal.
func (r *refRun) startSim() {
	var hands [MaxPlayers]CardSet
	for seat, h := range r.g.hands {
		hands[seat] = SetOf(refCards(h)...)
	}
	o := r.d.Observe(r.rng.IntN(r.g.n))
	sim := NewSim(&o, hands, r.g.partner)
	r.sim = &sim
}

func (r *refRun) result() {
	res, want := r.d.Result(), r.g.score()
	r.same("oudlers", refNames(res.Oudlers), refSorted(want.oudlers))
	r.same("points", int(res.Points), want.points)
	r.same("target", int(res.Target), want.target)
	r.same("made", res.Made, want.made)
	r.same("diff", res.Diff, want.diff)
	r.same("petit au bout", res.PetitAuBout, want.pab)
	r.same("slam", res.Chelem.Points, want.slam)
	r.same("per defender", res.PerDefender, want.each)
	sum := 0
	for seat, s := range want.scores {
		r.same("score", res.Scores[seat], s)
		sum += s
	}
	r.same("sum", sum, 0)
	if want.pab != 0 {
		r.seen["petit au bout"]++
	}
	for _, l := range r.g.poignees[min(1, len(r.g.poignees)):] {
		r.seen["second handful"] += min(l, 1)
	}
	if want.slam == 200 || want.slam == 400 {
		r.seen["slam"]++
	}
	if len(r.g.winners) > 0 && want.slam == -200 && !r.g.slam {
		r.seen["slam of the defence"]++
	}
	if want.points%2 != 0 {
		r.seen["odd half-points"]++
	}
	r.seen["scored"]++
}

// TestAgainstReference plays thousands of random deals on the engine and on the
// reference and compares them before and after every action.
func TestAgainstReference(t *testing.T) {
	deals, seed := 120, 0
	if testing.Short() {
		deals = 40
	}
	// TAROT_FUZZ=20000 plays more deals, TAROT_SEED=7 other ones.
	if n, err := strconv.Atoi(os.Getenv("TAROT_FUZZ")); err == nil {
		deals = n
	}
	if n, err := strconv.Atoi(os.Getenv("TAROT_SEED")); err == nil {
		seed = n
	}
	for n := 3; n <= 5; n++ {
		t.Run([]string{"three", "four", "five"}[n-3], func(t *testing.T) {
			t.Parallel()
			seen := map[string]int{}
			for i := range deals {
				r := newRefRun(t, n, NewRand(uint64(seed*10_000_000+n*1_000_000+i)), seen)
				if !r.bidding() {
					continue
				}
				r.call()
				r.discard()
				r.play()
				r.result()
				if t.Failed() {
					t.Fatalf("deal %d", i)
				}
			}
			t.Log(seen)
		})
	}
}
