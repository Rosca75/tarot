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

From level 2 up, two rules hold whatever the calculation says: no king, queen, knight or jack on a trick that is known to be lost
when a small card will do (`player.sensible`; the secret partner knows the sides before the others do), and the Excuse never waits for the last trick (`policy.timeExcuse`), unless the side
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
- *The Petit is not risked* when it has more than one chance in five of being lost, before the last three tricks. Before the
  end, nobody opens a trick with it while a bigger trump is out (`player.sensibleLead`).
- *An opponent's Petit is taken* by whoever can. During the learning nobody ever led the Petit, so the weights did not know what
  to do with one: the taker let it go more often than not. Level 4, which imagines the others with these weights, concluded that
  leading it was safe. Level 1 sees the chance four times out of five.

The value of a hand (`hand.go`) works the same way: 23 features (trumps, oudlers, kings, marriages, voids…)
whose weights are found by least squares on simulated deals. The sum predicts by how many half-points the contract will be made
or lost. It serves for the bids, the discard (`discard.go`) and the handful.

**Bids made for a pleasant game** (`bidding.go`, `beginner.go`, `master.go`). Bidding only for profit gave two boring habits:

- *Too many deals thrown away* because everybody passes. So a player gives up 2.5 half-points of margin on a Petite each time somebody
  passes before them (`gameLove`), level 1 also grows bolder as the others pass (`shyTable`), and level 4 gives up 10 points per defender
  before it passes a hand that level 3 would play (`thirst`).
- *Too many contracts without the dog*, above all with 5 players, where they were two deals out of five and often stole the Garde of
  the human. The thresholds of `usual` and `amateur` are higher than the profit alone would ask, and level 4 wants 80 % of chances
  for a Garde sans, 92 % for a Garde contre (`reckless`).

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
average score of the hero per deal, ± one standard error. Levels 1 to 3: 2000 deals (seed 1). Anything with level 4: 200 deals,
except the 4-player tables of level 4 (400 deals), with the real budget and no clock.

**How hard is each table for the same person?** This is what a human player feels. The reference is level 2, then level 3.

| Reference | Table of 1 | Table of 2 | Table of 3 | Table of 4 | Steps |
|---|---|---|---|---|---|
| Level 2, 3 players | +18.8 ± 1.2 | 0 | −18.4 ± 0.9 | −37.3 ± 3.2 | 18.8 / 18.4 / 17.2 |
| Level 2, 4 players | +18.4 ± 0.9 | 0 | −15.2 ± 0.9 | −28.2 ± 2.2 | 18.4 / 15.2 / 15.0 |
| Level 2, 5 players | +13.2 ± 1.3 | 0 | −10.7 ± 0.8 | −18.1 ± 3.0 | 13.2 / 10.7 / 9.1 |
| Level 3, 3 players | +48.4 ± 1.1 | +18.7 ± 0.9 | 0 | −23.0 ± 3.2 | 29.7 / 18.7 / 23.0 |
| Level 3, 4 players | +40.8 ± 0.9 | +14.4 ± 0.8 | 0 | −10.9 ± 1.8 | 26.3 / 14.4 / 10.9 |
| Level 3, 5 players | +30.5 ± 1.4 | +11.7 ± 0.8 | 0 | −12.3 ± 2.9 | 18.8 / 11.7 / 12.3 |

Every step is more than 4 standard errors, except level 2 going to a table of level 4 with 5 players (2.7). The last step is measured
on the deals of the tables of level 4 only, so it may differ by a few points from the subtraction of the two columns.

**What does one more level bring to the hero?** (in brackets: number of standard errors)

| Gain | Players | Table of 1 | Table of 2 | Table of 3 |
|---|---|---|---|---|
| 2 over 1 | 3 | +18.8 (16) | +14.5 (14) | +16.7 (15) |
| | 4 | +18.4 (20) | +13.3 (16) | +12.8 (13) |
| | 5 | +13.2 (10) | +9.9 (11) | +8.9 (9) |
| 3 over 2 | 3 | +29.6 (26) | +18.7 (20) | +18.4 (20) |
| | 4 | +22.4 (23) | +14.4 (17) | +15.2 (17) |
| | 5 | +17.2 (15) | +11.7 (14) | +10.7 (13) |
| 4 over 3 | 3 | +14.1 (4.3) | +15.8 (5.1) | +16.9 (6.7) |
| | 4 | +6.6 (2.2) | +19.4 (6.0) | +12.1 (4.8) |
| | 5 | +10.4 (2.7) | +12.6 (3.8) | +13.3 (4.7) |

The weak spot is level 4 among beginners with 4 players: it gains less there, probably because it expects the others to
have reasons for what they do. No setting of `belief.go` that was tried changed that. It does not matter in the game,
where the computer players all have the same level.

**Habits.** Levels 1 to 3 as above. Level 4 at a table of level 4 with one weaker hero.

| | Players | 1 | 2 | 3 | 4 |
|---|---|---|---|---|---|
| Passes | 3 | 72 % | 57 % | 56 % | 63 % |
| | 4 | 78 % | 76 % | 75 % | 80 % |
| | 5 | 82 % | 71 % | 70 % | 71 % |
| Contracts made | 3 | 52 % | 59 % | 72 % | 84 % |
| | 4 | 34 % | 51 % | 63 % | 69 % |
| | 5 | 60 % | 61 % | 67 % | 71 % |

Tables where everybody has the same level (4000 deals, 250 for level 4). A timid human always passes.

| | Players | 1 | 2 | 3 | 4 |
|---|---|---|---|---|---|
| Everybody passes | 3 | 6 % | under 1 % | under 1 % | under 1 % |
| | 4 | 11 % | 11 % | 6 % | 21 % |
| | 5 | under 1 % | under 1 % | under 1 % | 0 % |
| … with a timid human | 3 | 25 % | 6 % | 5 % | not measured |
| | 4 | 26 % | 25 % | 20 % | not measured |
| Garde sans or contre, among the contracts | 5 | 0 % | 12 % | 19 % | 20 % |

The aim was 55 to 65 % of contracts made for levels 3 and 4, as at a real table. Level 3 is close to it with 4 and 5 players. Level 4
wins more, because it is choosy and then plays the hand well. No slam was announced in these tournaments: the hands for it are too
rare. The tests check the announcement with a made-up hand. `petit_test.go` keeps the limits on deals thrown away, on
contracts without the dog and on the Petits led or let go.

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
