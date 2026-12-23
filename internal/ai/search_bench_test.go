package ai

import (
	"testing"

	"tarot/internal/tarot"
)

func BenchmarkLevel4(b *testing.B) {
	d := tarot.NewDeal(4, 1, tarot.NewRand(77))
	var players []Player
	for s := range 4 {
		players = append(players, New(Espresso, tarot.NewRand(uint64(s))))
	}
	var spots []tarot.Observation
	for !d.Over() {
		if d.Turn() >= 0 {
			spots = append(spots, d.Observe(d.Turn()))
		}
		act(b, d, players)
	}
	for i := 0; i < len(spots); i += 9 {
		o := spots[i]
		b.Run(string(o.Phase)+string(rune('a'+i/9)), func(b *testing.B) {
			for b.Loop() {
				budget := NormalBudget()
				budget.Workers = 1
				budget.Time = 0
				Evaluate(o, budget, tarot.NewRand(1))
			}
		})
	}
}
