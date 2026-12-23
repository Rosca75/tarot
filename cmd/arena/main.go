// Command arena makes the computer players compete, to check that each level is
// clearly stronger than the one below.
//
//	go run ./cmd/arena                                    quick comparison, 4 players
//	go run ./cmd/arena -players 5 -deals 5000             more precise
//	go run ./cmd/arena -heroes 2,3 -fields 1,2,3,4        how hard is each table?
//
// One seat, the hero, sits against a table where everybody else has the same
// level, the field. Every hero plays exactly the same deals in every seat, against
// every field, so the comparisons owe very little to luck.
package main

import (
	"flag"
	"fmt"
	"os"
	"strconv"
	"strings"
	"time"

	"tarot/internal/ai"
)

// options are the settings read on the command line.
type options struct {
	players        int
	deals          int
	seed           uint64
	workers        int
	worlds         int
	save           string
	heroes, fields []ai.Level
}

func main() {
	var o options
	heroes := flag.String("heroes", "1,2,3", "levels of the seat being measured")
	fields := flag.String("fields", "1,2,3", "levels of the rest of the table")
	flag.IntVar(&o.players, "players", 4, "players at the table: 3, 4 or 5")
	flag.IntVar(&o.deals, "deals", 1000, "number of deals; each is played once per seat, hero and field")
	flag.Uint64Var(&o.seed, "seed", 1, "seed of the first deal")
	flag.IntVar(&o.workers, "workers", 2, "deals played at the same time")
	flag.IntVar(&o.worlds, "worlds", 0, "imagined deals per card for level 4 (0: as in the game)")
	flag.StringVar(&o.save, "save", "", "file where the scores are written deal by deal")
	flag.Parse()

	var err error
	if o.heroes, err = levels(*heroes); err == nil {
		o.fields, err = levels(*fields)
	}
	if err == nil && (o.players < 3 || o.players > 5 || o.deals < 2 || o.workers < 1) {
		err = fmt.Errorf("players must be 3 to 5, deals at least 2, workers at least 1")
	}
	if err != nil {
		fmt.Fprintln(os.Stderr, "arena:", err)
		os.Exit(2)
	}
	begin := time.Now()
	r := o.compete()
	fmt.Printf("%d players, %d deals from seed %d, each played once per seat (%s)\n",
		o.players, o.deals, o.seed, time.Since(begin).Round(time.Second))
	r.print(os.Stdout)
	if err := r.write(o.save); err != nil {
		fmt.Fprintln(os.Stderr, "arena:", err)
		os.Exit(1)
	}
}

// levels reads a list such as "1,2,4".
func levels(text string) ([]ai.Level, error) {
	var list []ai.Level
	for _, word := range strings.Split(text, ",") {
		n, err := strconv.Atoi(strings.TrimSpace(word))
		if err != nil || n < 1 || n > 4 {
			return nil, fmt.Errorf("%q is not a level from 1 to 4", word)
		}
		list = append(list, ai.Level(n))
	}
	return list, nil
}
