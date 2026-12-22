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
// MarshalText/UnmarshalText: "S1".."S14","H..","D..","C..","T1".."T21","EX". S=spades H=hearts D=diamonds C=clubs
func (c Card) Suit() Suit; Rank() int; IsTrump() bool; IsOudler() bool; IsExcuse() bool; Value() Half; String() string
type Half int             // half-points
type Bid int8             // Pass=0, Petite, Garde, GardeSans, GardeContre ; text: "pass","petite","garde","gardeSans","gardeContre"
type Phase string         // "bidding","calling","discarding","announcing","playing","trickDone","scored"
type Poignee string       // "", "simple","double","triple"
type CardSet uint128-like bitset helper (two uint64 or [2]uint64) with Add/Has/Remove/Len/Cards — the AI relies on it for speed

type Rules struct{ Players int }  // HandSize(), DogSize(), PacketSize(), PoigneeSizes()

func NewDeal(players, dealer int, rng *rand.Rand) *Deal   // shuffles, deals. May be petit sec: d.Cancelled()
func NewDealFrom(players, dealer int, hands [][]Card, dog []Card) (*Deal, error)  // tests, lessons, AI simulation

type Deal struct{…}       // JSON-serialisable (saved games)
func (d *Deal) Phase() Phase; Turn() int
func (d *Deal) LegalBids() []Bid;         Bid(seat int, b Bid) error        // all pass → Phase scored? no: d.AllPassed()
func (d *Deal) CallableCards() []Card;    Call(seat int, c Card) error
func (d *Deal) DiscardChoices() []Card;   Discard(seat int, cards []Card, chelem bool) error
func (d *Deal) Announce(seat int, chelem bool) error                        // sans/contre only
func (d *Deal) AvailablePoignees(seat int) []Poignee
func (d *Deal) LegalCards() []Card;       Play(seat int, c Card, p Poignee) error
func (d *Deal) CollectTrick() (TrickResult, error)                          // trickDone → playing or scored
func (d *Deal) Result() *Result
func (d *Deal) Observe(seat int) Observation   // everything seat may legally know; no hidden card, ever
func LegalPlays(hand CardSet, trick []Play, …) CardSet                      // allocation-free, shared by AI rollouts
func TrickWinner(plays []Play) int
```
Errors are `*RuleError{Code string}`: `notYourTurn, wrongPhase, bidTooLow, cardNotInHand,
mustFollowSuit, mustTrump, mustOvertrump, calledSuitForbidden, badDiscardCount, cannotDiscardKing,
cannotDiscardOudler, trumpDiscardNotNeeded, cardNotCallable, poigneeNotAvailable`.

`Observation` contains: players, seat, own hand, dealer, turn, phase, bids so far, contract, called card,
known partner (or −1) , whether I am the partner, dog cards if they were shown, own discard if taker,
shown discarded trumps, all finished tricks, current trick, poignées shown, chelem announced, legal actions.

### internal/ai
```go
type Level int  // 1..4
type Player interface {
    Bid(o tarot.Observation) tarot.Bid
    Call(o tarot.Observation) tarot.Card
    Discard(o tarot.Observation) (cards []tarot.Card, chelem bool)
    Announce(o tarot.Observation) bool
    Play(o tarot.Observation) (tarot.Card, tarot.Poignee)
}
func New(level Level, rng *rand.Rand) Player
```
An illegal answer from an AI is a bug; `app` falls back to the first legal action and logs it.

### internal/coach
```go
type Reason struct{ Code string; Params map[string]any }   // translated in JS under coach.reason.<code>
type Hint struct{ Kind string; Bid *Bid; Card *Card; Cards []Card; Reasons []Reason }
type Feedback struct{ Verdict string /* great|ok|mistake */; Best *Card; Reasons []Reason }
func Suggest(o tarot.Observation, …) Hint
func Review(o tarot.Observation /* before the move */, played …) Feedback
```

### internal/store
Atomic JSON files in `os.UserConfigDir()/Tarot/` : `settings.json`, `stats.json`, `save.json`.
A corrupt file never prevents startup (renamed `.bad`, defaults used). Path overridable with
`TAROT_DATA_DIR` for tests.

## 3. App methods (JS bridge)

All return a value, never reject for a rule error: `Update.error` holds the code.

| Method | Returns |
|---|---|
| `Bootstrap()` | `{version, settings, stats, hasSave, locale}` (`locale`: OS language guess `fr/en/de/es`) |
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
           lessonsDone:string[], lastConfig:Config }
Config   { players:3|4|5, level:1|2|3|4, deals:number /* 0 = endless */, coach:boolean, seed?:number }

Update   { error:string, events:Event[], view:View, feedback:Feedback|null }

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
  contract:{bid:string, taker:number, called:Card|null, chelem:boolean}|null,
  dog:{count:number, cards:Card[]|null, location:'table'|'taker'|'defence'|'none'},
  trick:{number:number, total:number, leader:number, plays:[{seat,card}], winning:number /* seat, -1 */},
  lastTrick:{leader, plays, winner}|null,
  coach:{attackPoints:Half, defencePoints:Half, attackOudlers:number, target:Half, trumpsSeen:Card[]}|null, // coach mode
  result:DealResult|null, history:[{deal:number, contract:string, taker:number, made:boolean, scores:number[]}]
}
DealResult { taker, partner, bid, made, points:Half, target:Half, oudlers:Card[], diff:number,
             base:number, multiplier:number, petitAuBout:-1|0|1, poignees:[{seat,level,points}],
             chelem:{announced,made,points}, perDefender:number, scores:number[],
             hands:Card[][], dog:Card[], discard:Card[] }   // everything is revealed at the end
Event { type, seat?, card?, cards?, bid?, … }
```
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
fx/sound.js       play(name) – WebAudio synthesised, never throws
fx/anim.js        animate(), flyTo(), stagger(), confetti(), wait() – speed-aware, reduced-motion-aware
ui/               dom.js (h() helper, focus trap), dialog.js, toast.js, plaque.js
screens/menu/     launch menu, new-game setup
screens/table/    the game table: one file per zone + controller.js (update loop) + events.js (animations)
screens/learn/    lessons
screens/extras/   rules, statistics, settings
```
A screen exports `{ mount(root, params), unmount() }`; the router is `navigate(name, params)`.
CSS: `static/css/base.css` (tokens, reset, fonts), `ui.css`, `cards.css`, and one file or more per screen.
