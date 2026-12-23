# 01 — Architecture and contracts

This file is the contract between modules. Change it in the same commit as the code.

## 1. Flow

```
JS click ─► api.js ─► App.Method(args) ─► internal/tarot (validates, mutates) ─► Update
JS: apply Update: animate events in order, then render view
while (view.awaiting === 'none') → App.Advance()   // one computer step at a time
```

The frontend drives the pace. `Advance()` performs exactly **one** step (deal, one bid, one
computer card, trick collection, scoring…). No timers, goroutines or push events on the Go side.

## 2. Go packages

### internal/tarot
```go
type Card int8            // 0..77; -1 = NoCard. S1..S14=0..13, H=14..27, D=28..41, C=42..55, T1..T21=56..76, EX=77
// MarshalText/UnmarshalText: "S1".."S14","H..","D..","C..","T1".."T21","EX"; NoCard = "". S=spades H=hearts D=diamonds C=clubs
// Beware: the zero value of Card is S1, not NoCard.
const NoCard, Petit, TwentyOne, Excuse, DeckSize, MaxPlayers(=5); Jack, Knight, Queen, King   // ranks 11..14
func NewCard(s Suit, rank int) Card; ParseCard(string) (Card, error)
func (c Card) Suit() Suit; Rank() int; IsTrump() bool; IsOudler() bool; IsExcuse() bool; Value() Half; String() string; Valid() bool
type Suit int8            // Spades, Hearts, Diamonds, Clubs, Trumps, ExcuseSuit. The Excuse is NOT a trump (IsTrump false, Rank 0)
type Half int             // half-points
type Bid int8             // Pass=0, Petite, Garde, GardeSans, GardeContre ; text: "pass","petite","garde","gardeSans","gardeContre"
                          // Multiplier(), ShowsDog() (true for Petite and Garde)
type Phase string         // Bidding "bidding", Calling, Discarding, Announcing, Playing, TrickDone "trickDone", Scored
type Poignee string       // NoPoignee "", SimplePoignee "simple", DoublePoignee "double", TriplePoignee "triple" ; Points() 20/30/40

type CardSet struct{…}    // 78-bit set, copied by value, no allocation. JSON = list of cards
// SetOf(cards...), AllCards(), SuitCards(suit), TrumpsAbove(n)
// s.Add(c) s.Remove(c) s.Pop() (removes and returns the lowest)  — these three modify s
// s.Has Len IsEmpty Union Intersect Minus Contains OfSuit(suit) Lowest Highest Nth(n) Points() Half
// s.Cards() []Card (by number)   s.Display() []Card (order of the hand on screen, see §3)

type Rules struct{ Players int }  // HandSize(), DogSize(), PacketSize(), PoigneeSizes() [3]int, PoigneeSize(p)
func Target(oudlers int) Half     // 112, 102, 82, 72

// Random generator: math/rand/v2 everywhere. NewRand(seed uint64) *rand.Rand always gives the same sequence for a seed.
func NewDeal(players, dealer int, rng *rand.Rand) *Deal   // shuffles, deals. May be petit sec: d.Cancelled()
func NewDealFrom(players, dealer int, hands [][]Card, dog []Card) (*Deal, error)  // tests, lessons

type Deal struct{…}       // JSON-serialisable through a *Deal (saved games; contains hidden cards, never send it to JS)
func (d *Deal) Phase() Phase; Turn() int                                    // Turn is -1 when no player has to act
func (d *Deal) LegalBids() []Bid;         Bid(seat int, b Bid) error        // all pass → AllPassed()
func (d *Deal) CallableCards() []Card;    Call(seat int, c Card) error
func (d *Deal) DiscardChoices() []Card;   Discard(seat int, cards []Card, chelem bool) error
func (d *Deal) Announce(seat int, chelem bool) error                        // sans/contre only
func (d *Deal) AvailablePoignees(seat int) []Poignee                        // only at the player's turn, before their first card
func (d *Deal) LegalCards() []Card;       Play(seat int, c Card, p Poignee) error
func (d *Deal) BlockedCards() map[Card]string                               // current player: refused card → code
func (d *Deal) BlockedReason() string                                       // the same in one code, "" if all cards are legal
func (d *Deal) CollectTrick() (TrickResult, error)                          // trickDone → playing or scored
func (d *Deal) Result() *Result
func (d *Deal) Observe(seat int) Observation   // everything seat may legally know; no hidden card, ever
// State, for internal/game only: Rules Players Dealer Cancelled PetitSecSeat AllPassed Over Bids Taker Contract CalledCard
// Partner (true one!) SidesKnown Hand(seat) DealtHand(seat) Dog DogShown DiscardPile DiscardedTrumps ChelemAnnounced
// ShownPoignees CurrentTrick Tricks

type Play struct{ Seat int; Card Card }
type Trick struct{ Leader int; Plays []Play; Winner int }
type BidEntry struct{ Seat int; Bid Bid }
type ShownPoignee struct{ Seat int; Level Poignee; Cards []Card }
func LegalPlays(hand CardSet, trick []Play, leadBan Card) CardSet           // allocation-free, shared by AI rollouts
func WhyBlocked(hand CardSet, trick []Play, leadBan Card, c Card) string    // "" if legal, else the code
func TrickWinner(plays []Play) int                                          // a seat; -1 if empty or only the Excuse
func LedSuit(trick []Play) Suit                                             // ExcuseSuit if no suit is set yet
func PoigneeCards(hand CardSet, size int) []Card                            // the cards shown for a handful
```
Errors are `*RuleError{Code string}`: `notYourTurn, wrongPhase, bidTooLow, cardNotInHand,
mustFollowSuit, mustTrump, mustOvertrump, calledSuitForbidden, badDiscardCount, cannotDiscardKing,
cannotDiscardOudler, trumpDiscardNotNeeded, cardNotCallable, poigneeNotAvailable`. An action that returns
an error changes nothing. When trumps are led and the player has some, suit cards are refused with `mustTrump`.

Behaviour worth knowing:
- A cancelled deal, or one where all passed, stays in phase `bidding` with `Turn() == -1`; `Over()` is true.
- `Result()` returns a copy. `SidesKnown()` is true at the latest when the last card is played. `CurrentTrick().Winner`
  takes the slam-ending Excuse into account once the sides are known. `Observe` panics on a seat that does not exist:
  never pass it `Turn()` when it is -1.
- During `discarding`, the taker's hand already contains the dog. `Dog()` always returns the original dog.
- In `trickDone`, the last card has been played: call `CollectTrick()`. In `scored`, all hands are empty.
- `LegalPlays`' `leadBan` is `o.LeadBan()`: the called card during the first trick with 5 players, else `NoCard`. The ban
  concerns the leader of the first trick only, not a player who sets the suit after an Excuse.
- `TrickResult{Number, Leader, Winner, Plays, Points, ExcuseKeptBy, PetitLostBy, PetitAuBout, Last}`: the three seats are -1
  when nothing happened. It is public: `PetitLostBy` stays -1 while a 5-player partner is secret.
- `Result` has the JSON shape of `DealResult` (§3) plus `called`, `attackTricks` and `chelem.defence`.
  `base` = 25 + diff (positive). `perDefender` = (±base + 10×petitAuBout) × multiplier ± poignées + chelem.points,
  positive when defenders pay. `hands` are the hands as dealt.
- Excuse: whenever its final owner is not the side that won its trick, a half-point card goes the other way (±8 half-points),
  including when it is lost in the last trick. So the attack always has a whole number of points with 4 players.
- A slam by the defence after a slam announced by the attack costs 200 in all, not 400.
- With more trumps than a handful needs, the engine keeps secret the Petit first, then the highest trumps.

`Observation` (plain public fields, a copy): `Players Seat Dealer Phase Turn Hand Counts Bids Taker Contract Called
Partner(-1 while unknown to this seat) IAmPartner TakerAlone DogShown Dog Discard(taker only) DiscardedTrumps Discarded
Tricks Trick Poignees Chelem`, and what the seat may do now, empty when it is not its turn: `LegalBids Callable
DiscardCount DiscardChoices TrumpsToDiscard LegalCards AvailablePoignees`. The partner sees `Partner == Seat`.
Methods (pointer receiver): `Rules() LeadBan() Played() Unseen() VisiblePoints() Constraints()`.

```go
func (o *Observation) VisiblePoints() (attack, defence Half, attackOudlers CardSet)  // finished tricks + own discard
func (o *Observation) Constraints() Constraints                                      // certain facts about hidden cards
type Constraints struct{ Seats [5]SeatFacts; Unseen CardSet; HiddenCount int; HiddenCan CardSet }
type SeatFacts struct{ Count int; Must, Can CardSet; Void [5]bool; MaxTrump int }
// Must ⊆ real hand ⊆ Can. HiddenCount unseen cards (all in HiddenCan) are in nobody's hand: hidden dog or secret discard.
// Σ Count(other seats) + HiddenCount == Unseen.Len()
```
Fast simulations (value type, no allocation, no checks; `copy := sim` forks the game):
```go
func NewSim(o *Observation, hands [5]CardSet, partner int) Sim   // continue from an observation with imagined hands
func NewSimFrom(SimSetup{Players, Leader, Taker, Partner, Bid, Called, Chelem, Hands, Pile, Poignees}) Sim  // from trick 1
// sim.Hands[seat] Turn() Trick() Legal() CardSet  Play(c) winner|-1 (collects by itself)  Done() TricksDone()
// IsAttack(seat) AttackPoints() (Half, CardSet) AttackTricks() PerDefender() Score(seat) — the last two once Done
```

### internal/ai
```go
type Level int  // 1..4: Noisette, CafeCreme, Espresso, Ristretto
type Player interface {
    Bid(o tarot.Observation) tarot.Bid
    Call(o tarot.Observation) tarot.Card
    Discard(o tarot.Observation) (cards []tarot.Card, chelem bool)
    Announce(o tarot.Observation) bool
    Play(o tarot.Observation) (tarot.Card, tarot.Poignee)
}
func New(level Level, rng *rand.Rand) Player                               // normal budget
func NewWithBudget(level Level, rng *rand.Rand, budget Budget) Player      // tests: small, no clock
```
An illegal answer from an AI is a bug; `app` falls back to the first legal action and logs it. The players keep no
memory between two calls (everything is read again from the observation), so a saved game can resume with new ones.

For the coach, what level 4 thinks of every possible action:
```go
type Budget struct{ Worlds, Setup int; Time time.Duration; Workers int }   // imagined deals per card / per bid, call or
                                                                           // discard; clock limit (0 = none); threads (0 = all)
func NormalBudget() Budget
type Option struct{ Card tarot.Card; Bid tarot.Bid; Cards []tarot.Card; Chelem bool; Value, Win, Slam float64 }
func Evaluate(o tarot.Observation, budget Budget, rng *rand.Rand) []Option // nil if o.Seat has nothing to do
func EvaluateDiscard(o tarot.Observation, cards []tarot.Card, budget Budget, rng *rand.Rand) []Option
func Recommend(o tarot.Observation, options []Option) int                  // index of what level 4 would choose
```
- `Value` is the average score of the player at the end of the deal (points of the match, multiplier included), `Win` the
  chance that their side wins the deal, `Slam` the chance that it takes every trick. Compare values within one call only.
- Bidding: one option per legal bid (`Bid`). Calling: one per callable card (`Card`). Playing: one per legal card, in card
  order; interchangeable cards (the 3 and the 4 of a suit) get the same value.
- Discarding: about ten good discards (`Cards`), not all of them. To judge the player's own discard with the others:
  `EvaluateDiscard(o, theirs, budget, rng)`, whose first option is `theirs`. An extra option with `Chelem` true appears when
  a slam is likely. Announcing: two options, `Chelem` false and true.
- A panic in the threads of a simulation comes back in the goroutine of the caller, which can recover it.
- **Do not simply take the highest `Value`.** `Recommend` is the advice to give: it starts from the natural option (level 3's)
  and leaves it only when another one is better almost surely; it also avoids moves that no person would understand. After
  `EvaluateDiscard`, `Recommend` returns 0 unless another discard is clearly better than theirs.
- The noise on the gap between two cards is about 1 point for a defender and 3 for the taker at multiplier 1 with the normal
  budget, up to 5 when the contract hangs on this card; it grows with the multiplier. A smaller gap means nothing. The same
  seed gives the same values if the clock does not cut the search.
- Level 4 itself imagines fewer deals (`enough` in `master.go`): in tournaments more did not make it stronger.

### internal/coach
```go
type Reason struct{ Code string `json:"code"`; Params map[string]any `json:"params"` } // JS: t('coach.reason.'+code, params)
type Hint struct{ Kind string /* bid|call|discard|announce|play */; Bid *tarot.Bid; Card *tarot.Card; Cards []tarot.Card; Chelem bool; Reasons []Reason }
type Action struct{ Kind string; Bid tarot.Bid; Card tarot.Card; Cards []tarot.Card; Chelem bool }
type Feedback struct{ Verdict string /* great|ok|mistake */; Kind string; Best Hint; Reasons []Reason }
func New(rng *rand.Rand) *Coach
func (c *Coach) Suggest(o tarot.Observation) Hint
func (c *Coach) Review(before tarot.Observation, a Action) Feedback
```
The coach starts from `ai.Evaluate`, but it teaches, so some principles come before the figures:
- **The Petit** is never advised where an opponent can take it, unless there is no other trump (or no other card to lead) or
  two tricks are left. Opening a trick with it is a mistake during the first two thirds of the deal, whatever the simulations say.
- **A good card on the king** of an opponent, when only a ruff could take the trick back and a small card would do, is judged
  strictly (`gaveMaster`).
- **Bids** (`prudent`): a Garde sans or contre needs 96 % of chances, a Garde 55 %, a Petite 47 %. A Garde is never called a mistake
  because the hand was worth more; `couldDare` says so. The hands of lesson 9 are tested against the coach.
- **Reasons** never argue against the advice, and never recall a rule (`mustFollow`…) when there is something else to say.

### internal/game
The match: who sits where, successive deals, scores, statistics, conversion of the engine's state into `View` and
`Event`s, saved game. `internal/game` holds the logic of §3; `app*.go` in package main only locks and delegates.

### internal/store
Atomic JSON files in `os.UserConfigDir()/Tarot/` : `settings.json`, `stats.json`, `save.json`.
A corrupt file never prevents startup (renamed `.bad`, defaults used). Path overridable with
`TAROT_DATA_DIR` for tests. The store tells "no file" from "a file that cannot be read now" (antivirus, backup…):
- each operation is tried five times in 160 ms (once only for a file that has already resisted);
- settings and statistics stay in memory once read;
- `ChangeStats(func(*Stats))` keeps the changes that could not be written and applies them to the real file as soon as it
  can be read and written again (`FlushStats`, after every step). Unread statistics are never overwritten;
- settings that could not be read are kept as `.bad` before new ones replace them;
- `Healthy()` is false while something cannot be read or saved. A save that cannot be deleted is emptied.

## 3. App methods (JS bridge)

All return a value, never reject for a rule error: `Update.error` holds the code.

| Method | Returns |
|---|---|
| `Bootstrap()` | `{version, settings, stats, hasSave, locale, storageOk}` (`locale`: display language of the OS, one of `fr/en/de/es`) |
| `SaveSettings(settings)` | the settings, sanitised |
| `NewGame(config)` | `Update` |
| `ResumeGame()` | `Update` |
| `GetView()` | `View` |
| `Advance()` | `Update` |
| `Bid(bid)` / `Call(card)` / `Discard(cards, chelem)` / `Announce(chelem)` / `Play(card, poignee)` | `Update` |
| `NextDeal()` | `Update` |
| `AbandonGame()` | `bool` (deletes the save) |
| `Hint()` | `Hint` |
| `ResetStats()` | stats |
| `Quit()` | – |

```ts
Settings { language:'fr'|'en'|'de'|'es', sound:boolean, volume:0..1, speed:'slow'|'normal'|'fast',
           fourColours:boolean, playerName:string, confirmPlay:boolean, tableTheme:'jardin'|'zinc'|'nuit',
           lessonsDone:string[], lastConfig:Config|null }   // "" language = follow the system (Bootstrap.locale)
Config   { players:3|4|5, level:1|2|3|4, deals:number /* 0 = endless */, coach:boolean, seed?:number }

Update   { error:string, events:Event[], view:View, feedback:Feedback|null,
           unsaved:boolean }                              // the game or the statistics cannot be saved for now; say it once

View {
  gameId:string, config:Config, version:number,          // version grows with each change
  dealNumber:number, phase:string,                        // Phase + "cancelled" + "matchOver" + "none"
  awaiting:'none'|'bid'|'call'|'discard'|'announce'|'play'|'nextDeal'|'gameOver',
  dealer:number, turn:number, taker:number /* -1 */, partner:number /* -1 while unknown to the human */,
  iAmPartner:boolean,                                     // the human holds the called card
  seats:[{ seat, name, character, isHuman, cardCount, bid:string|null, role:'unknown'|'taker'|'partner'|'defender',
           tricks:number, score:number, poignee:string }],
  hand:Card[],                 // the human's cards, sorted for display (order below)
  legalCards:Card[], blockedReason:string|null,           // code explaining why other cards are illegal
  legalBids:string[], callable:Card[],
  discard:{count:number, allowed:Card[]}|null,
  poignees:string[],           // available to the human right now
  contract:{bid:string, taker:number, called:Card|null, chelem:boolean, multiplier:number,
            won:Card[], lost:Card[], target:Half}|null,  // oudlers won and lost by the attack in the finished tricks (public),
                                                         // points it needs for now; only the taker's while the partner is secret
  dog:{count:number, cards:Card[]|null, location:'table'|'taker'|'defence'|'none'},
  trick:{number:number, total:number, leader:number, plays:[{seat,card}], winning:number /* seat, -1 */},
  lastTrick:{leader, plays, winner}|null,
  coach:{sidesKnown:boolean, attackPoints:Half, defencePoints:Half, attackOudlers:number, target:Half,
         trumpsSeen:Card[]}|null,         // coach mode, once there is a taker; points are 0 while !sidesKnown
  result:DealResult|null, history:[{deal:number, contract:string, taker:number, made:boolean, scores:number[]}]
}
DealResult { taker, partner, bid, made, points:Half, target:Half, oudlers:Card[], diff:number,
             base:number, multiplier:number, petitAuBout:-1|0|1, poignees:[{seat,level,points}],
             chelem:{announced,made,points}, perDefender:number, scores:number[],
             hands:Card[][], dog:Card[], discard:Card[] }   // everything is revealed at the end
Event { type, seat?, card?, cards?, bid?, … }
```
How the bridge behaves:
- `error` is a `RuleError` code, or `unknown`. A request that makes no sense now (no game, `Advance` while the
  human must act) gives `wrongPhase`; a human action during a computer player's turn gives `notYourTurn`.
  Nothing changes then: a loop on `Advance` must stop on a non-empty `error`. Without a game, `view.gameId` is `""`.
- `NewGame` only emits `gameStart`; the first `Advance` deals. `NextDeal` deals at once (no `gameStart`).
- A petit sec or a deal where everybody passed has phase `cancelled` and `awaiting: none`; the next `Advance` deals.
- With a Petite or a Garde the dog is revealed in the same update as `contract` (or `call`), with `dog.location:
  'table'` and the human's hand not yet holding it; the next `Advance` emits `dogTaken`.
- The last trick is collected and scored in one step (`trickWon` … `dealScored`, then `matchOver`).
  `matchOver.ranking` is the list of seats, best first (equal scores in seat order).
- `seats[].name` is the character id; the human has `name: ""` and `character: "you"` (show `playerName`).
- `config.seed` is never sent back. `NewGame` stores the config (without seed) as `settings.lastConfig`.
- The match is saved after every step (`save.json`), and the save is deleted when the match ends. Every random
  draw is derived from the seed and the position in the match, so a resumed game continues identically (level 4
  also has a time limit, which a slow machine can hit).

`Stats` (the `stats` of `Bootstrap` and of `ResetStats`, stored in `stats.json`). Coach-mode games are not counted.

```ts
Stats    { version:1, totals:StatLine, tables:TableStats[] }   // tables: only those played, sorted by players then level
TableStats = StatLine & { players:3|4|5, level:1|2|3|4 }
StatLine {
  deals:number, dealsWon:number,          // scored deals; won = the human's score for the deal is > 0
  matches:number, matchesWon:number,      // finished matches (an endless one counts when abandoned or replaced); won = first or tied first
  contracts:{ petite:Tally, garde:Tally, gardeSans:Tally, gardeContre:Tally },  // the human as taker
  partner:Tally,                          // the human as the called partner (5 players)
  defence:Tally,                          // the human in defence; made = the contract was defeated
  totalScore:number,                      // sum of the human's deal scores (may be negative)
  bestDealScore:number,                   // best score of one deal, 0 if none was positive
  slams:{ announced:number, made:number },// human taker: announced, and all tricks won (announced or not)
  petitAuBout:number,                     // deals where the bonus went to the human's side
  poignees:{ simple:number, double:number, triple:number },   // declared by the human
  streak:{ current:number, best:number }  // consecutive deals won
}
Tally    { taken:number, made:number }
```
`totals` is kept by Go (not to be recomputed by summing `tables`: its streak is over all deals in order).

Event types, in the order they can occur: `gameStart`, `deal{dealer}`, `petitSec{seat}`, `bid{seat,bid}`, `allPass`,
`contract{seat,bid}`, `call{seat,card}`, `dogReveal{cards}`, `dogTaken{seat}`, `discardDone{seat,trumps:Card[]}`,
`chelem{seat}`, `poignee{seat,level,cards}`, `play{seat,card}`, `partnerRevealed{seat}`,
`trickWon{seat,cards,points}`, `excuseKept{seat}`, `petitCaptured{seat,from}`, `petitAuBout{seat}`, `dealScored`, `matchOver{ranking}`.

Hand display order, left to right: trumps (high → low, Excuse first), then S, H, C, D (high → low),
which alternates colours.

In JS a half-point `h` displays as `h/2` with the locale's decimal separator.

## 4. Frontend modules (`static/js/`)

```
app.js            boot, router between screens
api.js            the only window.go user; falls back to POST /api/<Method> under the devserver
state.js          shared state {settings, stats, view, screen…}
i18n/index.js     t(key, params), tn(key,count), setLanguage(), onLanguageChange(), formatHalf()
i18n/{fr,en,de,es}/{common,menu,table,coach,lessons,rules}.js   export default { 'flat.dotted.key': 'text {param}' }
cards/index.js    cardSvg(id,{fourColours}) → SVG string (cached); cardBack(); cardName(id) → localised name
cards/{pips,courts,trumps-*,excuse,frame}.js
characters/index.js  characterSvg(id, mood) moods: idle|happy|sad|thinking ; mouse = mascot
fx/sound.js       play(name, {value, mine}) – WebAudio synthesised, never throws
fx/anim.js        animate(), flyTo(), stagger(), confetti(), wait() – speed-aware, reduced-motion-aware
ui/               dom.js (h() helper, focus trap), dialog.js, toast.js, plaque.js, storage.js (warns when nothing can be saved)
screens/menu/     launch menu, new-game setup
screens/table/    the game table: one file per zone + controller.js (update loop) + events.js (animations)
screens/learn/    lessons
screens/extras/   rules, statistics, settings
```
A screen exports `{ mount(root, params), unmount() }`; the router is `navigate(name, params)`.
CSS: `static/css/base.css` (tokens, reset, fonts), `ui.css`, `cards.css`, and one file or more per screen.
