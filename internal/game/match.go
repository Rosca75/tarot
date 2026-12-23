package game

import (
	crand "crypto/rand"
	"encoding/binary"
	"encoding/hex"
	"math/rand/v2"
	"slices"

	"tarot/internal/ai"
	"tarot/internal/coach"
	"tarot/internal/store"
	"tarot/internal/tarot"
)

// cast lists the computer characters; their names are translated in JS.
var cast = []string{"gaston", "colette", "marcel", "odette", "lucien", "simone", "hector", "fleur"}

// Streams keep the random sequences drawn from one seed independent.
const (
	streamCast = iota + 1
	streamDeal
	streamAI
	streamCoach
)

// advisor is what the game asks of the coach.
type advisor interface {
	Suggest(o tarot.Observation) coach.Hint
	Review(before tarot.Observation, a coach.Action) coach.Feedback
}

// Match is one game in progress. All it holds is saved: nothing else (and in
// particular no running random generator) is needed to continue it.
type Match struct {
	id         string
	cfg        Config // without the seed, which must not reach the interface
	seed       uint64
	characters []string // by seat
	scores     []int    // by seat, cumulated
	firstDeal  int      // dealer of the first deal
	dealt      int      // number of deals dealt, cancelled ones included
	version    int      // grows with each change
	deal       *tarot.Deal
	dogPending bool // the dog is shown but not yet in the taker's hand
	history    []HistoryEntry
	over       bool

	record *store.DealRecord // set by the step that scored a deal

	newAI    func(ai.Level, *rand.Rand) ai.Player
	newCoach func(*rand.Rand) advisor
}

// defaultPlayers plugs in the real computer players and coach.
func (m *Match) defaultPlayers() {
	m.newAI = ai.New
	m.newCoach = func(rng *rand.Rand) advisor { return coach.New(rng) }
}

// mix derives a new seed from several numbers (splitmix64 finaliser).
func mix(parts ...uint64) uint64 {
	var h uint64
	for _, p := range parts {
		h += p + 0x9e3779b97f4a7c15
		h = (h ^ (h >> 30)) * 0xbf58476d1ce4e5b9
		h = (h ^ (h >> 27)) * 0x94d049bb133111eb
		h ^= h >> 31
	}
	return h
}

// random returns 64 bits from the system, for the seed and the game id.
func random() uint64 {
	var b [8]byte
	if _, err := crand.Read(b[:]); err != nil {
		panic(err) // the system has no random source: nothing sensible to do
	}
	return binary.LittleEndian.Uint64(b[:])
}

// rng returns a generator that depends only on the seed, the stream and the
// moment of the game, so that a resumed game draws the same numbers.
func (m *Match) rng(stream, n int) *rand.Rand {
	return tarot.NewRand(mix(m.seed, uint64(stream), uint64(n)))
}

// NewMatch sits the players down. No card is dealt until the first Advance.
func NewMatch(cfg Config) (*Match, []Event) {
	cfg = cfg.Sanitise()
	m := &Match{seed: cfg.Seed, version: 1, history: []HistoryEntry{}}
	m.defaultPlayers()
	for m.seed == 0 {
		m.seed = random() >> 11 // fits in a JavaScript number if ever typed back
	}
	cfg.Seed = 0
	m.cfg = cfg
	m.id = hex.EncodeToString(binary.LittleEndian.AppendUint64(nil, random()))
	rng := m.rng(streamCast, 0)
	others := slices.Clone(cast)
	rng.Shuffle(len(others), func(i, j int) { others[i], others[j] = others[j], others[i] })
	m.characters = append([]string{"you"}, others[:cfg.Players-1]...)
	m.scores = make([]int, cfg.Players)
	m.firstDeal = rng.IntN(cfg.Players)
	return m, []Event{{Type: evGameStart}}
}

// waitingForCards is true before the first deal and after a cancelled one.
func (m *Match) waitingForCards() bool {
	return m.deal == nil || m.deal.Cancelled() || m.deal.AllPassed()
}

// Awaiting tells what the human has to do now.
func (m *Match) Awaiting() string {
	switch {
	case m.over:
		return AwaitGameOver
	case m.waitingForCards() || m.dogPending:
		return AwaitNone
	case m.deal.Phase() == tarot.Scored:
		return AwaitNextDeal
	case m.deal.Turn() != Human:
		return AwaitNone
	}
	switch m.deal.Phase() {
	case tarot.Bidding:
		return AwaitBid
	case tarot.Calling:
		return AwaitCall
	case tarot.Discarding:
		return AwaitDiscard
	case tarot.Announcing:
		return AwaitAnnounce
	case tarot.Playing:
		return AwaitPlay
	}
	return AwaitNone
}

// Over is true once the last deal of the match is scored.
func (m *Match) Over() bool { return m.over }

// ranking lists the seats from the best score to the worst. Equal scores are
// listed in seat order, so the human comes first among them.
func (m *Match) ranking() []int {
	seats := make([]int, len(m.scores))
	for i := range seats {
		seats[i] = i
	}
	slices.SortStableFunc(seats, func(a, b int) int { return m.scores[b] - m.scores[a] })
	return seats
}

// humanWon is true when nobody has a better score than the human.
func (m *Match) humanWon() bool { return m.scores[Human] == slices.Max(m.scores) }
