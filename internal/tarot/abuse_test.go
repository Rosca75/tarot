package tarot

import (
	"encoding/json"
	"math/rand/v2"
	"reflect"
	"testing"
)

// These tests misuse the engine on purpose: random actions at random moments,
// with cards and seats that may not exist, and damaged save files.

// dealState copies the whole private state, to compare it later.
func dealState(d *Deal) Deal {
	c := *d
	c.bids, c.poignees, c.trick, c.tricks = d.Bids(), d.ShownPoignees(), copyTrick(d.trick), d.Tricks()
	return c
}

// abuse calls one random action with random arguments and returns its error.
func abuse(d *Deal, rng *rand.Rand) error {
	seat := rng.IntN(8) - 2
	if rng.IntN(2) == 0 {
		seat = d.Turn()
	}
	card := func() Card {
		if hand := d.Hand(seat); rng.IntN(3) > 0 && !hand.IsEmpty() {
			return hand.Nth(rng.IntN(hand.Len()))
		}
		return Card(rng.IntN(256) - 128)
	}
	switch rng.IntN(6) {
	case 0:
		return d.Bid(seat, Bid(rng.IntN(8)-2))
	case 1:
		return d.Call(seat, card())
	case 2:
		var list []Card // nil now and then
		for range rng.IntN(9) {
			list = append(list, card())
		}
		if rng.IntN(3) == 0 && d.Phase() == Discarding {
			list = d.DiscardChoices()[:d.Rules().DogSize()]
		}
		return d.Discard(seat, list, rng.IntN(4) == 0)
	case 3:
		return d.Announce(seat, rng.IntN(4) == 0)
	case 4:
		_, err := d.CollectTrick()
		return err
	}
	p := []Poignee{"", "", "", "simple", "double", "triple", "nonsense"}[rng.IntN(7)]
	return d.Play(seat, card(), p)
}

func TestRandomAbuse(t *testing.T) {
	scored := 0
	for i := range 200 {
		rng := NewRand(uint64(i))
		d := NewDeal(3+i%3, i%3, rng)
		for !d.Over() {
			before := dealState(d)
			err := abuse(d, rng)
			if err != nil && !reflect.DeepEqual(before, dealState(d)) {
				t.Fatalf("deal %d: an action refused with %q changed the deal", i, err)
			}
			if err == nil && reflect.DeepEqual(before, dealState(d)) {
				t.Fatalf("deal %d: an action was accepted without any effect", i)
			}
			if !d.Over() && rng.IntN(4) == 0 {
				step(t, d, rng, randomCard) // makes the deal move on
			}
		}
		if d.Phase() == Scored {
			scored++
			sum := 0
			for _, s := range d.Result().Scores {
				sum += s
			}
			if sum != 0 {
				t.Fatalf("deal %d: the scores add up to %d", i, sum)
			}
		}
	}
	if scored < 80 {
		t.Errorf("only %d deals reached the end: the test checks too little", scored)
	}
}

// TestDamagedSaves changes random characters: loading must refuse the file or
// give a deal that works, never crash.
func TestDamagedSaves(t *testing.T) {
	loaded := 0
	for i := range 4000 {
		rng := NewRand(uint64(i))
		d := NewDeal(3+i%3, 0, rng)
		for n := rng.IntN(100); n > 0 && !d.Over(); n-- {
			step(t, d, rng, randomCard)
		}
		save, err := json.Marshal(d)
		if err != nil {
			t.Fatal(err)
		}
		for range 1 + rng.IntN(3) {
			save[rng.IntN(len(save))] = "0123456789-,[]{}\"STHDCEX"[rng.IntN(24)]
		}
		var back Deal
		if json.Unmarshal(save, &back) != nil {
			continue
		}
		loaded++
		for range 50 {
			_ = abuse(&back, rng)
		}
		for seat := range back.Players() {
			o := back.Observe(seat)
			o.Constraints()
			o.VisiblePoints()
		}
	}
	t.Logf("%d damaged files still made sense", loaded)
}

// scribble overwrites every number reachable from a value.
func scribble(v reflect.Value) {
	switch v.Kind() {
	case reflect.Pointer:
		if !v.IsNil() {
			scribble(v.Elem())
		}
	case reflect.Struct:
		for i := range v.NumField() {
			if v.Type().Field(i).IsExported() {
				scribble(v.Field(i))
			}
		}
	case reflect.Slice:
		for i := range v.Len() {
			scribble(v.Index(i))
		}
	case reflect.Int, reflect.Int8:
		if v.CanSet() {
			v.SetInt(99)
		}
	}
}

// TestReturnedDataIsACopy modifies everything the deal hands out.
func TestReturnedDataIsACopy(t *testing.T) {
	for i := range 60 {
		rng := NewRand(uint64(i))
		d := NewDeal(3+i%3, 0, rng)
		for !d.Over() {
			before, _ := json.Marshal(d)
			result, _ := json.Marshal(d.Result())
			for _, out := range []any{
				d.Bids(), d.LegalBids(), d.CallableCards(), d.DiscardChoices(), d.LegalCards(), d.AvailablePoignees(d.Turn()),
				d.ShownPoignees(), d.CurrentTrick(), d.Tricks(), d.Observe(i % 3), d.Result(),
			} {
				p := reflect.New(reflect.TypeOf(out))
				p.Elem().Set(reflect.ValueOf(out))
				scribble(p)
			}
			after, _ := json.Marshal(d)
			resultAfter, _ := json.Marshal(d.Result())
			if string(before) != string(after) || string(result) != string(resultAfter) {
				t.Fatalf("deal %d, %s: modifying a returned value changed the deal", i, d.Phase())
			}
			step(t, d, rng, slammer)
		}
		if d.Phase() == Scored {
			result, _ := json.Marshal(d.Result())
			scribble(reflect.ValueOf(d.Result()))
			if again, _ := json.Marshal(d.Result()); string(again) != string(result) {
				t.Fatal("modifying the result changed the deal")
			}
		}
	}
}
