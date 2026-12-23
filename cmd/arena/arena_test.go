package main

import (
	"math"
	"strings"
	"testing"

	"tarot/internal/ai"
)

func TestAverage(t *testing.T) {
	mean, err := average([]float64{1, 2, 3, 4})
	if mean != 2.5 || math.Abs(err-0.6455) > 0.001 {
		t.Errorf("got %v ± %v", mean, err)
	}
}

func TestLevels(t *testing.T) {
	if list, err := levels("1, 4"); err != nil || len(list) != 2 || list[1] != ai.Ristretto {
		t.Errorf("got %v, %v", list, err)
	}
	for _, bad := range []string{"", "5", "0", "1;2"} {
		if _, err := levels(bad); err == nil {
			t.Errorf("%q accepted", bad)
		}
	}
}

// TestCompete checks that a hero among equals scores zero on average (the
// scores of a deal add up to zero), and that the number of workers changes nothing.
func TestCompete(t *testing.T) {
	o := options{players: 5, deals: 20, seed: 3, workers: 1, heroes: []ai.Level{2, 3}, fields: []ai.Level{2}}
	one := o.compete()
	o.workers = 3
	three := o.compete()
	for i := range o.deals {
		if one.scores[0][0][i] != 0 {
			t.Fatalf("deal %d: %v instead of 0", i, one.scores[0][0][i])
		}
		if one.scores[1][0][i] != three.scores[1][0][i] {
			t.Fatalf("deal %d depends on the workers", i)
		}
	}
	var b strings.Builder
	one.print(&b)
	if !strings.Contains(b.String(), "3 over 2") {
		t.Error(b.String())
	}
}
