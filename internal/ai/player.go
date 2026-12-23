package ai

import (
	"math"
	"math/rand/v2"

	"tarot/internal/tarot"
)

// skill is what separates levels 2 and 3. They reason in the same way, but the
// amateur forgets the cards that have been played, misjudges hands and does not
// always see the best card.
type skill struct {
	memory   int        // number of past tricks they remember: cards, voids, gifts
	slip     [3]float64 // size of the errors of judgement about a card, with 3, 4 and 5 players; 0 = none
	slack    float64    // a card judged worse than the best by more than this is never played
	misjudge float64    // error on the value of a hand, in half-points
	bids     [3]ladder  // what they want before bidding
	keepSlip float64    // carelessness of the discard
	handful  float64    // chance of winning wanted before showing a handful
}

var amateur = skill{
	memory:   2,
	slip:     [3]float64{0, 0.25, 0.25},
	slack:    2,
	misjudge: 9,
	bids:     [3]ladder{{0, -14, -4, 18, 28}, {0, -10, -1, 20, 28}, {0, -14, -5, 28, 45}},
	keepSlip: 4,
	handful:  0.45,
}

var experienced = skill{
	memory: 99, bids: usual, handful: 0.55,
}

// player is a computer player of level 2 or 3.
type player struct {
	rng   *rand.Rand
	skill skill
}

// blur is a random error of the given size.
func (p *player) blur(size float64) float64 {
	if size == 0 {
		return 0
	}
	return p.rng.NormFloat64() * size
}

func (p *player) Bid(o tarot.Observation) tarot.Bid {
	return p.skill.bids[o.Players-3].choose(&o, p.blur(p.skill.misjudge))
}

func (p *player) Call(o tarot.Observation) tarot.Card {
	return callFrom(o.Hand, tarot.SetOf(o.Callable...))
}

func (p *player) Discard(o tarot.Observation) ([]tarot.Card, bool) {
	if pile, ok := slamDiscard(&o); ok {
		return pile.Cards(), true
	}
	w := learnt.Keep[o.Players-3]
	for i := range w {
		w[i] += p.blur(p.skill.keepSlip)
	}
	pile := bestDiscard(&o, &w, tarot.CardSet{})
	return pile.Cards(), false
}

func (p *player) Announce(o tarot.Observation) bool { return surelySlam(o.Hand) }

func (p *player) Play(o tarot.Observation) (tarot.Card, tarot.Poignee) {
	m := recall(&o)
	v := seen(&o, &m)
	if p.skill.memory < len(o.Tricks) {
		p.forget(&o, &m, &v)
	}
	handful := p.handful(&o)
	if v.legal.Len() == 1 {
		return v.legal.Lowest(), handful
	}
	v.prepare()
	v.setPartner(o.Partner)
	v.legal = v.timeExcuse()
	v.legal = v.sensible()
	return p.pick(&v), handful
}

// forget keeps the last tricks only, with the piles of tricks, which stay on the
// table, and the partner once known.
func (p *player) forget(o *tarot.Observation, m *memory, v *view) {
	old := *m
	*m = newMemory()
	for i := max(0, len(o.Tricks)-p.skill.memory); i < len(o.Tricks); i++ {
		m.follow(o, o.Tricks[i].Plays)
	}
	m.follow(o, o.Trick.Plays)
	m.tricks, m.called, m.winners = old.tricks, old.called, old.winners
	v.unseen = tarot.AllCards().Minus(m.seen).Minus(o.Hand).Minus(o.Discard)
}

// pick chooses a card, with the errors of judgement of the level. The errors are
// limited: a card that is clearly bad is never played.
func (p *player) pick(v *view) tarot.Card {
	slip := p.skill.slip[v.players-3]
	if slip == 0 {
		return v.pick()
	}
	w := v.weights()
	cards := v.distinct().Cards()
	scores, best := make([]float64, len(cards)), math.Inf(-1)
	for i, c := range cards {
		scores[i] = float64(v.score(c, w))
		best = max(best, scores[i])
	}
	choice, top := tarot.NoCard, math.Inf(-1)
	for i, c := range cards {
		if scores[i] < best-p.skill.slack {
			continue
		}
		if s := scores[i] + p.blur(slip); s > top {
			choice, top = c, s
		}
	}
	return choice
}

// sensible removes the cards that nobody would play after a few evenings of
// practice. The learnt weights avoid them nearly always; this makes it certain.
func (v *view) sensible() tarot.CardSet {
	if v.table.led == tarot.ExcuseSuit {
		return v.sensibleLead()
	}
	if !v.mem.called && v.role != rolePartner { // the partner knows the sides from the start
		return v.legal
	}
	// wasted: big cards on a trick that is lost for sure. The Petit is an
	// exception near the end, when it could cost the final bonus.
	// stingy and gifts: small cards, and court cards that are not masters, on a
	// trick that is ours for sure. A master goes too when its suit is being ruffed.
	var wasted, cheap, stingy, gifts tarot.CardSet
	for rest := v.legal.Minus(tarot.SetOf(tarot.Excuse)); !rest.IsEmpty(); {
		c := rest.Pop()
		ours, _ := v.chances(c)
		small := c.Value() <= 1
		switch {
		case ours < 0.01 && small:
			cheap.Add(c)
		case ours < 0.01 && !small && (c != tarot.Petit || v.left > 3):
			wasted.Add(c)
		case ours > 0.99 && small && !c.IsTrump():
			stingy.Add(c)
		case ours > 0.99 && !small && !c.IsTrump() && (v.above(c) > 0 || v.table.best.IsTrump() && c.Suit() == v.table.led):
			gifts.Add(c)
		}
	}
	if !cheap.IsEmpty() {
		return v.legal.Minus(wasted)
	}
	if !gifts.IsEmpty() {
		return v.legal.Minus(stingy)
	}
	return v.legal
}

// sensibleLead refuses to open a trick with the Petit while a higher trump may
// still take it. In the last three tricks it may be its best chance.
func (v *view) sensibleLead() tarot.CardSet {
	others := v.legal.Minus(tarot.SetOf(tarot.Petit, tarot.Excuse))
	if v.left <= 3 || others.IsEmpty() || v.above(tarot.Petit) == 0 {
		return v.legal
	}
	return v.legal.Minus(tarot.SetOf(tarot.Petit))
}

// handful decides whether to show a handful. Its bonus goes to the side that
// wins the deal, so one shows it when that is likely to be ours.
func (p *player) handful(o *tarot.Observation) tarot.Poignee {
	if len(o.AvailablePoignees) == 0 {
		return tarot.NoPoignee
	}
	chance := 0.6 // a defender with that many trumps will usually beat the contract
	if o.Seat == o.Taker {
		chance = chanceAbove(learnt.Keep[o.Players-3].valueOf(o.Hand, o.Players)/spreads[o.Players-3] + 0.5)
	}
	if chance < p.skill.handful {
		return tarot.NoPoignee
	}
	return o.AvailablePoignees[len(o.AvailablePoignees)-1]
}
