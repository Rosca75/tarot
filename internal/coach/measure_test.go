package coach

import (
	"flag"
	"fmt"
	"sort"
	"strings"
	"testing"
	"time"

	"tarot/internal/ai"
	"tarot/internal/tarot"
)

// The measures below are for whoever changes the thresholds of review.go. They only
// run on demand, since they take minutes:
//
//	go test ./internal/coach -run Measure -v -measure 30 -measure-players 4
var measurePlayers = flag.Int("measure-players", 0, "3, 4 or 5; 0 for all")

var measure = flag.Int("measure", 0, "deals per level and number of players in the measures")

// TestMeasureVerdicts counts how often each level is congratulated or corrected.
func TestMeasureVerdicts(t *testing.T) {
	if *measure == 0 {
		t.Skip("only with -measure")
	}
	for _, players := range []int{3, 4, 5} {
		if *measurePlayers != 0 && players != *measurePlayers {
			continue
		}
		for _, level := range []ai.Level{1, 2, 3, 4} {
			verdicts, causes := map[string]int{}, map[string]int{}
			var slowest time.Duration
			for seed := range uint64(*measure) {
				d := tarot.NewDeal(players, int(seed)%players, tarot.NewRand(seed+5000))
				p := ai.New(level, tarot.NewRand(seed))
				for !d.Over() {
					if d.Phase() == tarot.TrickDone {
						_, err := d.CollectTrick()
						check(t, err)
						continue
					}
					o := d.Observe(d.Turn())
					judged := d.Turn() == int(seed)%players || o.Phase != tarot.Playing
					a := act(t, d, p, o)
					if !judged || (&study{o: &o, kind: a.Kind}).forced() {
						continue
					}
					begin := time.Now()
					f := New(tarot.NewRand(seed)).Review(o, a)
					slowest = max(slowest, time.Since(begin))
					verdicts[a.Kind+" "+f.Verdict]++
					if f.Verdict != verdictOK && a.Kind == kindPlay {
						causes[f.Verdict+" "+f.Reasons[0].Code]++
					}
				}
			}
			t.Logf("%d players, level %d, slowest %v: %s", players, level, slowest.Round(time.Millisecond), shares(verdicts))
			t.Logf("    %s", counts(causes))
		}
	}
}

// shares turns "play ok": 80 and so on into percentages for each kind of action.
func shares(m map[string]int) string {
	var parts []string
	for _, kind := range []string{kindBid, kindCall, kindDiscard, kindAnnounce, kindPlay} {
		ok, bad, great := m[kind+" ok"], m[kind+" mistake"], m[kind+" great"]
		if n := ok + bad + great; n > 0 {
			parts = append(parts, fmt.Sprintf("%s n=%d mistake %.1f%% great %.1f%%", kind, n,
				100*float64(bad)/float64(n), 100*float64(great)/float64(n)))
		}
	}
	return strings.Join(parts, " | ")
}

// counts prints a tally, most frequent first.
func counts(m map[string]int) string {
	keys := make([]string, 0, len(m))
	for k := range m {
		keys = append(keys, k)
	}
	sort.Slice(keys, func(i, j int) bool { return m[keys[i]] > m[keys[j]] || m[keys[i]] == m[keys[j]] && keys[i] < keys[j] })
	for i, k := range keys {
		keys[i] = fmt.Sprintf("%s %d", k, m[k])
	}
	return strings.Join(keys, ", ")
}
