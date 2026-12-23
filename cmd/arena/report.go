package main

import (
	"fmt"
	"io"
	"math"
	"os"
	"strings"

	"tarot/internal/ai"
	"tarot/internal/tarot"
)

// average returns the mean of a list and its standard error: the true value is
// within two errors of the mean 19 times out of 20.
func average(list []float64) (mean, err float64) {
	n := float64(len(list))
	for _, x := range list {
		mean += x / n
	}
	for _, x := range list {
		err += (x - mean) * (x - mean)
	}
	return mean, math.Sqrt(err / (n - 1) / n)
}

// minus subtracts two lists of scores obtained on the same deals. Luck mostly
// cancels out, so the difference is known much better than each score.
func minus(a, b []float64) []float64 {
	d := make([]float64, len(a))
	for i := range a {
		d[i] = a[i] - b[i]
	}
	return d
}

// print writes the tables.
func (r *results) print(w io.Writer) {
	fmt.Fprintf(w, "\nAverage score of the hero per deal (± standard error)\n%-10s", "")
	for _, f := range r.fields {
		fmt.Fprintf(w, "  %18s", fmt.Sprintf("table of level %d", f))
	}
	fmt.Fprintln(w)
	for h, hero := range r.heroes {
		fmt.Fprintf(w, "hero %d    ", hero)
		for f := range r.fields {
			mean, err := average(r.scores[h][f])
			fmt.Fprintf(w, "  %+10.2f ± %5.2f", mean, err)
		}
		fmt.Fprintln(w)
	}
	r.printSteps(w)
	r.printHabits(w)
}

// printSteps shows the gap between two neighbours, in both directions.
func (r *results) printSteps(w io.Writer) {
	if len(r.heroes) > 1 {
		fmt.Fprintln(w, "\nWhat a better hero gains (and by how many standard errors)")
	}
	for h := 1; h < len(r.heroes); h++ {
		fmt.Fprintf(w, "%d over %d  ", r.heroes[h], r.heroes[h-1])
		for f := range r.fields {
			printStep(w, minus(r.scores[h][f], r.scores[h-1][f]))
		}
		fmt.Fprintln(w)
	}
	if len(r.fields) > 1 {
		fmt.Fprintln(w, "\nWhat the hero loses at a stronger table")
	}
	for h, hero := range r.heroes {
		for f := 1; f < len(r.fields); f++ {
			if f == 1 {
				fmt.Fprintf(w, "hero %d    ", hero)
			}
			fmt.Fprintf(w, "  %d→%d:", r.fields[f-1], r.fields[f])
			printStep(w, minus(r.scores[h][f], r.scores[h][f-1]))
		}
		if len(r.fields) > 1 {
			fmt.Fprintln(w)
		}
	}
}

// printStep writes one difference.
func printStep(w io.Writer, difference []float64) {
	mean, err := average(difference)
	fmt.Fprintf(w, "  %+9.2f (%5.1f se)", mean, math.Abs(mean)/math.Max(err, 1e-9))
}

// printHabits shows how each level bids and how long it thinks.
func (r *results) printHabits(w io.Writer) {
	fmt.Fprintf(w, "\nAll passed: %.1f %% of the deals\n", 100*float64(r.passed)/float64(r.played))
	fmt.Fprintln(w, "level   pass petite  garde   sans contre | made: petite  garde   sans contre    all | handfuls  slams | ms/action  slowest")
	for level := ai.Level(1); level <= 4; level++ {
		h := &r.habits[level]
		if h.decisions == 0 {
			continue
		}
		bids, made, taken := 0, 0, 0
		for b := range h.bids {
			bids, made, taken = bids+h.bids[b], made+h.made[b], taken+h.taken[b]
		}
		fmt.Fprintf(w, "%5d", level)
		for b := range h.bids {
			fmt.Fprintf(w, " %5.1f%%", percent(h.bids[b], bids))
		}
		fmt.Fprint(w, " |      ")
		for b := tarot.Petite; b <= tarot.GardeContre; b++ {
			fmt.Fprintf(w, " %5.1f%%", percent(h.made[b], h.taken[b]))
		}
		fmt.Fprintf(w, " %5.1f%% | %8d %3d/%d | %9.2f %8.0f\n", percent(made, taken), h.handfuls, h.slamsMade, h.slams,
			float64(h.thinking.Microseconds())/1000/float64(h.decisions), float64(h.slowest.Microseconds())/1000)
	}
}

func percent(part, whole int) float64 {
	if whole == 0 {
		return 0
	}
	return 100 * float64(part) / float64(whole)
}

// write saves the scores of the heroes in a CSV file, one line per deal, to
// compare two versions of the program on the same deals later.
func (r *results) write(name string) error {
	if name == "" {
		return nil
	}
	var b strings.Builder
	b.WriteString("deal")
	for _, hero := range r.heroes {
		for _, field := range r.fields {
			fmt.Fprintf(&b, ",hero%d-table%d", hero, field)
		}
	}
	for i := range r.deals {
		fmt.Fprintf(&b, "\n%d", r.seed+uint64(i))
		for h := range r.heroes {
			for f := range r.fields {
				fmt.Fprintf(&b, ",%.2f", r.scores[h][f][i])
			}
		}
	}
	return os.WriteFile(name, []byte(b.String()+"\n"), 0o644)
}
