# 04 — The four computer levels

Code: `internal/ai`. Tournaments: `cmd/arena`. Contract with the rest of the program: `docs/01-ARCHITECTURE.md`.

**Nobody cheats.** A level only receives a `tarot.Observation`, which has no hidden card in it. Level 4 imagines
the hidden cards; it never sees them.

## 1. What each level is like

| | 1 Noisette | 2 Café crème | 3 Espresso | 4 Ristretto |
|---|---|---|---|---|
| Who | learnt the rules last week | plays with the family | regular at the club | wins the club's tournament |
| Remembers | nothing | the last two tricks, who the partner is | every card, who ran out of what, the dog | the same |
| Bids | counts pretty cards, on a whim | sees the value of a hand, with errors | exact value of the hand | tries each bid in 256 imagined deals |
| Discard | small cards, points and voids forgotten | sensible, sometimes careless | best by the value of the hand | tries a dozen in imagined deals |
| Cards | wins when possible, forgets the Petit and the trumps | right idea, errors between close cards | weighs 62 arguments, no error | tries each card in 128 imagined deals |
| Handful | half of the time | if the contract looks fair | if winning is likely | from the simulated chance of winning |
| Slam | never | only with an unbeatable hand | the same | the same, or 90 % of the simulated deals |

From level 2 up, two rules hold whatever the calculation says: no big card on a trick that is known to be lost when a
small one will do (`player.sensible`), and the Excuse never waits for the last trick (`policy.timeExcuse`), unless the side
has won every trick, where it must come last to complete the slam.

## 2. How a card is chosen (levels 2 and 3)

`features.go` lists 62 simple arguments about a card: chance that my side wins the trick times the points in it, value
given away, "it is a master", "it leaves my queen unprotected", "it leads a suit where the taker ruffs", "it hunts the
Petit"… Each is a number between 0 and about 1. The chances come from counting: the cards not seen yet, how many each player holds,
who has run out of a suit (`view.go`).

Each argument has a weight, and the card with the highest sum is played. The weights depend on the role (taker, partner,
defender), on the stage of the deal (three thirds), on the kind of move (lead, follow, ruff, discard; trick open, ours
or theirs) and on the number of players. They are in `weights.json`.

**Where the weights come from.** Nobody typed them. The program plays random deals against itself (`fit_play_test.go`). At
some moments it tries every legal card, plays each version of the deal to the end, and moves the weights towards the cards
that scored best. Two details made the difference:

- the student must be decided (`-sharp 4`). With a soft choice it learnt to hesitate between two cards rather than to pick the
  better one;
- half of its opponents are older versions of itself (`-pool`). Alone, it learnt to beat its own habits and lost against
  the previous version. A longer training is not always a better one: each result was compared with all the previous ones
  (`-fit duel`), and the best was kept for each number of players.

After a few million decisions the weights have found many textbook habits by themselves: a defender continues the suit a partner
opened and loads a trick that is ours; the taker plays the long suit and ruffs with small trumps.

**What was added by hand** (`policy.principle`, `plan.go`), because learning alone did it badly:

- *Taking the trumps.* The taker leads a master trump to catch the Petit, or to cash a long suit afterwards, when strong
  enough. The profit comes several tricks later and the learning hardly ever saw it.
- *A defender does not lead trumps*, unless half of their hand is trumps. The learning had gone the other way: three
  defenders leading trumps in chorus did well together, but a human partner would not understand, and it is not what one is
  taught.
- *The Petit is not risked* when it has more than one chance in five of being lost, before the last three tricks.

The value of a hand (`hand.go`) works the same way: 23 features (trumps, oudlers, kings, marriages, voids…)
whose weights are found by least squares on simulated deals. The sum predicts by how many half-points the contract will be made
or lost. It serves for the bids, the discard (`discard.go`) and the handful.

**Level 2** uses the same reasoning with holes in it: it remembers two tricks only (so it may not know that a queen has
become master, or that the taker is out of hearts), it misjudges its hand, and a random error is added to its opinion of each card
(not with 3 players, where forgetting is enough to make the step even). A card that looks clearly bad is never played, so the
mistakes stay believable.

**Level 1** is separate code (`beginner.go`): a dozen rules of thumb with probabilities.

## 3. How level 4 thinks

1. `Constraints()` says what is certain about the hidden cards. `worlds.go` deals them at random within these facts.
2. `belief.go` makes the deal believable: for each hidden hand, would its owner have bid like that, discarded like that,
   played these cards? Cards are exchanged between hands so that likely worlds come up more often (Metropolis algorithm).
   This is how it guesses the secret partner, where the Petit is, or that a player who passed has a weak hand.
3. `search.go` plays each legal card in the same imagined worlds, the rest of the deal being played by the level 3 policy. The
   score is the real one: contract, Petit au bout, handfuls, slam.
4. `master.go` compares the results with those of the card level 3 would have played.

Bids, the call and the discard are chosen in the same way. For a bid, the others finish the bidding with the level 3 rule in
half of the worlds and stay silent in the other half, so level 4 does not count too much on them.

Three things made level 4 really stronger than level 3, and not only slower:

- **It doubts its own results.** One contract made or lost moves the average a lot, so the best average is often luck. Level 4
  leaves the natural card only if another gains more than one standard error of the difference (`caution`). Before that, its
  card play was no better than level 3's, and worse against beginners.
- **It does not expect perfect opponents.** In each world every player gets random little preferences (`moods`), so the plans do
  not depend on the others playing exactly like level 3.
- **It respects the principles of section 2**, unless the gain is at least 4 points more than the doubt.

With these, 400 worlds are not better than 100, so 128 are enough. The number is fixed, so the same seed gives the same game on any
computer; a clock limit (0.6 s) only cuts the search on a very slow one.

## 4. How to improve the weights

The workshop is in `internal/ai/fit_*_test.go`. It never goes into the application, and only runs with `-fit`:

```sh
go test ./internal/ai -run Fit -v -fit play -players 4 -minutes 4 -rate 0.002 -pool old1.json,old2.json -out new.json
go test ./internal/ai -run Fit -v -fit hand -from new.json -out new2.json     # value of a hand; prints the spreads of bidding.go
go test ./internal/ai -run Fit -v -fit call -from new2.json -out new3.json    # which king to call
go test ./internal/ai -run Fit -v -fit duel -from new3.json -against old1.json
```

Add `-timeout 0` beyond ten minutes. A new file replaces `weights.json` only if it wins its duels against several older ones and the
tournaments below are still even; then look at `spreads`, `usual` (bidding.go) and `amateur` (player.go) again. The present weights
come from the best run for each number of players, about four minutes of learning each on four processors, after several earlier ones.

## 5. Measured results

Method: one seat, the hero, sits against a table where everybody else has the same level. Each deal is played once with the
hero in every seat, and every hero and table gets exactly the same deals, so luck mostly cancels out. The figures are the
average score of the hero per deal, ± one standard error. Levels 1 to 3: 2000 deals (seed 1). Anything with level 4: 400 deals
with 3 and 5 players (300 for the tables of level 4), 600 with 4 (400 for the tables of level 4), with the real budget and no
clock.

**How hard is each table for the same person?** This is what a human player feels. The reference is level 2, then level 3.

| Reference | Table of 1 | Table of 2 | Table of 3 | Table of 4 | Steps |
|---|---|---|---|---|---|
| Level 2, 3 players | +18.4 ± 1.2 | 0 | −18.3 ± 0.9 | −38.5 ± 2.5 | 18.4 / 18.3 / 20.1 |
| Level 2, 4 players | +15.0 ± 0.9 | 0 | −15.8 ± 0.9 | −26.0 ± 2.1 | 15.0 / 15.8 / 11.6 |
| Level 2, 5 players | +13.5 ± 1.4 | 0 | −10.3 ± 1.0 | −23.9 ± 3.2 | 13.5 / 10.3 / 14.2 |
| Level 3, 3 players | +47.9 ± 1.1 | +18.9 ± 0.9 | 0 | −20.9 ± 2.3 | 29.1 / 18.9 / 20.9 |
| Level 3, 4 players | +36.5 ± 0.9 | +14.5 ± 0.8 | 0 | −9.1 ± 1.8 | 22.1 / 14.5 / 9.1 |
| Level 3, 5 players | +32.1 ± 1.5 | +12.6 ± 1.0 | 0 | −12.9 ± 3.1 | 19.6 / 12.6 / 12.9 |

Every step is more than 4 standard errors. The last one is measured on the deals of the tables of level 4 only, so it may differ
by a point from the subtraction of the two columns.

**What does one more level bring to the hero?** (in brackets: number of standard errors)

| Gain | Players | Table of 1 | Table of 2 | Table of 3 |
|---|---|---|---|---|
| 2 over 1 | 3 | +18.4 (16) | +14.6 (15) | +16.8 (15) |
| | 4 | +15.0 (17) | +10.9 (14) | +10.3 (10) |
| | 5 | +13.5 (10) | +12.4 (12) | +10.3 (8) |
| 3 over 2 | 3 | +29.6 (26) | +18.9 (20) | +18.3 (20) |
| | 4 | +21.5 (23) | +14.5 (17) | +15.8 (17) |
| | 5 | +18.6 (15) | +12.6 (13) | +10.3 (11) |
| 4 over 3 | 3 | +11.8 (5.1) | +18.8 (8.4) | +19.5 (10.6) |
| | 4 | +5.6 (3.7) | +13.5 (8.0) | +12.8 (8.9) |
| | 5 | +13.3 (4.1) | +16.5 (5.7) | +13.9 (5.7) |

The weak spot is level 4 among beginners with 4 players: it gains less there, probably because it expects the others to
have reasons for what they do. No setting of `belief.go` that was tried changed that. It does not matter in the game,
where the computer players all have the same level.

**Habits.** Levels 1 to 3 as above. Level 4 at a table of level 4 with one weaker hero.

| | Players | 1 | 2 | 3 | 4 |
|---|---|---|---|---|---|
| Passes | 3 | 78 % | 58 % | 57 % | 69 % |
| | 4 | 85 % | 79 % | 77 % | 85 % |
| | 5 | 86 % | 70 % | 67 % | 73 % |
| Contracts made | 3 | 53 % | 59 % | 71 % | 85 % |
| | 4 | 38 % | 54 % | 65 % | 74 % |
| | 5 | 62 % | 62 % | 66 % | 72 % |

The aim was 55 to 65 % for levels 3 and 4, as at a real table. Level 3 is close to it with 4 and 5 players. Level 4 wins
more, because it is choosy and then plays the hand well. Made to bid like level 3, it won 72 % of its contracts instead of
82 % (4 players, table of level 3) and lost 3.4 ± 1.5 points per deal, so its own judgement was kept. With 4 players,
everybody passes in about one deal out of four. No slam was announced in these tournaments: the hands for it are too rare.
The tests check the announcement with a made-up hand.

**Time.** In the conditions of the game (clock, all processors), 36 deals where everybody is level 4 on a 4-core machine:
4 to 8 ms for a typical card, 61 ms for the slowest, 52 ms for the slowest discard, 20 ms for the slowest bid. On a single
core, the slowest decision of all the tournaments took 0.4 s. Levels 1 to 3 answer in about 0.01 ms.

To do it again (a few seconds for the first line, about ten minutes for the others; `-save` keeps the scores deal by deal,
to add up runs with different seeds):

```sh
go run ./cmd/arena -players 4 -deals 2000 -heroes 1,2,3 -fields 1,2,3
go run ./cmd/arena -players 4 -deals 400 -heroes 3,4 -fields 1,2,3 -workers 3 -save a.csv
go run ./cmd/arena -players 4 -deals 400 -heroes 2,3 -fields 3,4 -workers 3 -save b.csv
```
