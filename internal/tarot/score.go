package tarot

// PoigneeScore is a handful as it appears in the result.
type PoigneeScore struct {
	Seat   int     `json:"seat"`
	Level  Poignee `json:"level"`
	Points int     `json:"points"` // 20, 30 or 40, always positive
}

// ChelemScore describes the slam part of the result.
type ChelemScore struct {
	Announced bool `json:"announced"` // the taker announced it
	Made      bool `json:"made"`      // the attack won every trick
	Defence   bool `json:"defence"`   // the defence won every trick
	Points    int  `json:"points"`    // seen from the attack: 400, 200, 0 or -200
}

// Result is the complete explanation of the score of a deal:
//
//	PerDefender = (±Base + 10×PetitAuBout) × Multiplier ± poignées + Chelem.Points
//
// where ± is + when the contract is made and - when it is lost.
type Result struct {
	Taker   int    `json:"taker"`
	Partner int    `json:"partner"` // -1 if the taker plays alone
	Bid     Bid    `json:"bid"`
	Called  Card   `json:"called"`
	Made    bool   `json:"made"`
	Points  Half   `json:"points"`  // won by the attack
	Target  Half   `json:"target"`  // needed by the attack
	Oudlers []Card `json:"oudlers"` // won by the attack

	Diff        int            `json:"diff"`        // distance to the target in full points, >= 0
	Base        int            `json:"base"`        // 25 + Diff
	Multiplier  int            `json:"multiplier"`  // 1, 2, 4 or 6
	PetitAuBout int            `json:"petitAuBout"` // 1 attack, -1 defence, 0 none
	Poignees    []PoigneeScore `json:"poignees"`
	Chelem      ChelemScore    `json:"chelem"`

	AttackTricks int   `json:"attackTricks"`
	PerDefender  int   `json:"perDefender"` // what each defender pays (negative: receives)
	Scores       []int `json:"scores"`      // by seat; the sum is always 0

	Hands   [][]Card `json:"hands"` // as dealt, in display order
	Dog     []Card   `json:"dog"`
	Discard []Card   `json:"discard"` // empty with a Garde sans or contre
}

// clone copies a result and its lists, so that the caller cannot modify ours.
func (r *Result) clone() *Result {
	c := *r
	c.Oudlers = append([]Card{}, r.Oudlers...)
	c.Poignees = append([]PoigneeScore{}, r.Poignees...)
	c.Scores = append([]int{}, r.Scores...)
	c.Dog = append([]Card{}, r.Dog...)
	c.Discard = append([]Card{}, r.Discard...)
	c.Hands = make([][]Card, len(r.Hands))
	for i, hand := range r.Hands {
		c.Hands[i] = append([]Card{}, hand...)
	}
	return &c
}

// settle applies the scoring rules to a finished tally. poignees is the sum of
// the bonuses of the handfuls shown. It fills only the numbers of the Result, no
// list, so that simulations can call it without allocating memory.
func settle(t *tally, bid Bid, announced bool, poignees int) Result {
	points, oudlers := t.settled()
	r := Result{
		Bid: bid, Points: points, Target: Target(oudlers.Len()),
		Multiplier: bid.Multiplier(), PetitAuBout: t.petitAuBout(), AttackTricks: t.won,
	}
	r.Made = r.Points >= r.Target
	gap := int(r.Points - r.Target)
	sign := 1
	if !r.Made {
		sign, gap = -1, -gap
	}
	r.Diff = (gap + 1) / 2 // half-points to points, rounded up
	r.Base = 25 + r.Diff
	r.Chelem = settleChelem(t, announced)
	r.PerDefender = (sign*r.Base+10*r.PetitAuBout)*r.Multiplier + sign*poignees + r.Chelem.Points
	return r
}

// settleChelem gives the slam bonus. A slam by the defence costs 200 to the
// attack; an announced slam that ends that way is not punished twice.
func settleChelem(t *tally, announced bool) ChelemScore {
	c := ChelemScore{Announced: announced, Made: t.won == t.total, Defence: t.won == 0}
	switch {
	case c.Made && announced:
		c.Points = 400
	case c.Made:
		c.Points = 200
	case c.Defence, announced:
		c.Points = -200
	}
	return c
}

// share returns how many times PerDefender a seat receives. Each defender pays
// once; the partner receives one share and the taker all the others.
func share(players, seat, taker, partner int) int {
	switch {
	case seat == taker && partner >= 0:
		return players - 3
	case seat == taker:
		return players - 1
	case seat == partner:
		return 1
	}
	return -1
}

// tally replays the finished tricks for the given partner.
func (d *Deal) tally(partner int) tally {
	pile := d.discard
	if !d.contract.ShowsDog() {
		pile = d.dog
	}
	t := newTally(attackOf(d.taker, partner), d.rules.HandSize(), d.contract, pile)
	for _, trick := range d.tricks {
		t.add(trick.Plays)
	}
	return t
}

// score builds the full result at the end of the deal.
func (d *Deal) score(t tally) *Result {
	bonus, shown := 0, []PoigneeScore{}
	for _, p := range d.poignees {
		bonus += p.Level.Points()
		shown = append(shown, PoigneeScore{Seat: p.Seat, Level: p.Level, Points: p.Level.Points()})
	}
	r := settle(&t, d.contract, d.chelem, bonus)
	r.Taker, r.Partner, r.Called = d.taker, d.partner, d.called
	r.Poignees = shown
	_, oudlers := t.settled()
	r.Oudlers = oudlers.Cards()
	r.Dog, r.Discard = d.dog.Display(), d.discard.Display()
	for seat := range d.Players() {
		r.Scores = append(r.Scores, r.PerDefender*share(d.Players(), seat, d.taker, d.partner))
		r.Hands = append(r.Hands, d.dealt[seat].Display())
	}
	return &r
}
