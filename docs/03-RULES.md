# 03 — Rules implemented

French Tarot, FFT rules. This file is the specification of `internal/tarot`.

## Cards
78 cards: 4 suits × 14 (1–10, Valet 11, Cavalier 12, Dame 13, Roi 14), 21 trumps, the Excuse.
**Oudlers (bouts)**: trump 1 (*Petit*), trump 21, Excuse.

Value in **half-points**: oudler 9, Roi 9, Dame 7, Cavalier 5, Valet 3, anything else 1.
Total 182 half-points = 91 points.

| Players | Hand | Dog (chien) | Packet size |
|---|---|---|---|
| 3 | 24 | 6 | 4 |
| 4 | 18 | 6 | 3 |
| 5 | 15 | 3 | 3 |

Seats are numbered in playing order: after seat `s` comes `(s+1) % n` (anticlockwise at a
real table, i.e. the player on one's right). First to bid and first to lead: `dealer+1`.
The dealer moves to `(dealer+1) % n` at each deal, including cancelled ones.

**Petit sec**: a player holding the Petit as only trump, without the Excuse, cancels the deal
before bidding. Cards are redealt by the next dealer. A cancelled deal does not count in the
number of deals of the match.

## Bidding
One round, each player speaks once: pass, or a bid strictly higher than the current one.
Petite (×1) < Garde (×2) < Garde sans (×4) < Garde contre (×6). All pass → redeal (not counted).
The round stops early if someone bids Garde contre.

## Five players: calling a king
Right after the bidding, before the dog is shown, the taker calls a king (may be one of
their own). With all four kings in hand they call a queen; with the four queens too, a knight;
then a jack. The holder is the secret partner, known to all only when the called card is
played (or seen in the dog). If the called card is in the taker's hand or in the dog, the
taker plays alone (1 against 4).
On the first trick, nobody may lead the suit of the called card, except with the called card
itself (exception: a leader who has nothing else).

## Dog and discard
- Petite, Garde: the dog is shown to all, joins the taker's hand, and the taker discards the
  same number of cards. Never a king or an oudler. Trumps only when there are not enough other
  cards, and then only the number needed; discarded trumps are shown to everyone.
  The discard counts for the attack.
- Garde sans: dog stays hidden, counts for the attack.
- Garde contre: dog stays hidden, counts for the defence.

## Announcements
- **Chelem**: the taker may announce it after the discard (or before the first trick on
  sans/contre). The announcer leads the first trick, whoever dealt.
- **Poignée**: declared by a player just before playing their first card, by showing exactly
  the required number of trumps. The Excuse may be one of them only if the player has no other
  trump to show instead (it then proves there are no others).

| Players | Simple (20) | Double (30) | Triple (40) |
|---|---|---|---|
| 3 | 13 | 15 | 18 |
| 4 | 10 | 13 | 15 |
| 5 | 8 | 10 | 13 |

## Play
- Follow suit if possible. If not, trump. If no trump, discard anything.
- Whenever a trump is played (ruffing or trump led), one must go over the highest trump of the
  trick if able; if not able, still play a trump (any).
- The Excuse can be played at any time. It never wins the trick (exception below). If led, the
  next card sets the suit.
- The Excuse stays with the side that played it, which gives a half-point card in exchange.
  Exceptions:
  - played in the last trick, it goes to the opponents — unless its side has won every
    previous trick, in which case the Excuse wins the last trick (slam);
  - if its side wins no trick at all in the deal, it goes to the opponents.
  Value accounting: keeping the Excuse is +9 half-points −1 for the card given. The same exchange applies in the
  other direction when the Excuse is lost in a last trick won by its own side.

## Score
Target for the attack: 56 / 51 / 41 / 36 points with 0 / 1 / 2 / 3 oudlers captured.
`diff = |points − target|`, half points rounded up (in favour of the winning side).
The contract is made only if points ≥ target exactly (40.5 for 41 is a loss by 1).

`base = (25 + diff + petitAuBout) × multiplier`, sign + if made, − if lost, where
`petitAuBout` = ±10 seen from the attack independently of the result.
More exactly: `S = (±(25 + diff) + pab) × mult ± poignées + chelem`.

- **Petit au bout**: the Petit is played in the last trick; +10 to the side winning that trick
  (or in the second-to-last trick when the attack makes a slam ending with the Excuse).
- **Poignées**: 20/30/40 each, to the side that wins the deal, whoever showed it. Not multiplied.
- **Chelem** (attack): announced and made +400, not announced and made +200, announced and
  failed −200. Defence winning every trick: −200 for the attack (in
  all, also when the attack had announced a slam).

`S` is paid by/to each defender: 
- 3 players: taker +2S, each defender −S
- 4 players: taker +3S, each defender −S
- 5 players with partner: taker +2S, partner +S, each of 3 defenders −S; alone: taker +4S.

The sum of scores of a deal is always 0.
