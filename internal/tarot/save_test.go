package tarot

import (
	"encoding/json"
	"reflect"
	"strings"
	"testing"
)

// TestSaveAtEveryStep saves and reloads the deal before every single action,
// then checks that both copies are and stay identical until the end.
func TestSaveAtEveryStep(t *testing.T) {
	phases := map[Phase]int{}
	for players := 3; players <= 5; players++ {
		rng := NewRand(uint64(10 + players))
		for i := range 60 {
			d := NewDeal(players, i%players, rng)
			for {
				b, err := json.Marshal(d)
				if err != nil {
					t.Fatal(err)
				}
				var loaded Deal
				if err := json.Unmarshal(b, &loaded); err != nil {
					t.Fatalf("phase %s: %v\n%s", d.Phase(), err, b)
				}
				if !reflect.DeepEqual(d, &loaded) {
					t.Fatalf("phase %s: the loaded deal is different", d.Phase())
				}
				phases[d.Phase()]++
				if d.Over() {
					break
				}
				seed := rng.Uint64()
				step(t, &loaded, NewRand(seed), randomCard) // same action on both copies
				step(t, d, NewRand(seed), randomCard)
				if !reflect.DeepEqual(d, &loaded) {
					t.Fatalf("phase %s: the copies diverge", d.Phase())
				}
			}
		}
	}
	for _, p := range []Phase{Bidding, Calling, Discarding, Announcing, Playing, TrickDone, Scored} {
		if phases[p] == 0 {
			t.Errorf("phase %s was never saved", p)
		}
	}
}

func TestDamagedSavesAreRefused(t *testing.T) {
	d := calm(t)
	taking(t, d, Garde)
	wantCode(t, d.Discard(1, d.DiscardChoices()[:6], false), "")
	rng := NewRand(5)
	for range 12 {
		step(t, d, rng, randomCard)
	}
	raw, _ := json.Marshal(d)
	good := string(raw)
	for _, change := range [][2]string{
		{`"version":1`, `"version":9`},
		{`"players":4`, `"players":5`},
		{`"players":4`, `"players":-1`},
		{`"dealer":0`, `"dealer":8`},
		{`["garde"`, `["petite","petite"`},
		{`["garde"`, `["garde","garde"`},
		{`"called":""`, `"called":"S14"`},
		{`"called":"",`, ``},
		{`"started":true`, `"started":false`},
		{`"collected":2`, `"collected":3`},
		{`"collected":2`, `"collected":1`},
		{`"discard":[`, `"discard":["T5",`},
		{`"plays":[`, `"plays":[{"card":"T21","poignee":"triple"},`},
		{`"S1"`, `"S2"`},
		{`"hands":`, `"mains":`},
		{`{`, `[`},
	} {
		if !strings.Contains(good, change[0]) {
			t.Fatalf("%s is not in the save: %s", change[0], good)
		}
		broken := strings.Replace(good, change[0], change[1], 1)
		loaded := *d
		if err := json.Unmarshal([]byte(broken), &loaded); err == nil {
			t.Errorf("save accepted after replacing %s by %s", change[0], change[1])
		}
		if !reflect.DeepEqual(*d, loaded) {
			t.Error("a failed load must not change the deal")
		}
	}
	// A deal that has not reached the play cannot contain cards played.
	early, _ := json.Marshal(calm(t))
	broken := strings.Replace(string(early), `"plays":[]`, `"plays":[{"card":"S1"}]`, 1)
	if json.Unmarshal([]byte(broken), new(Deal)) == nil {
		t.Error("cards played during the bidding are accepted")
	}
}
