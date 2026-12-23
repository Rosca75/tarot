# 02 — Design direction

**One idea: a game of tarot at a café terrace on a Paris street corner, over one day.**
It comes from the original 2011 deck, whose trumps were photos of Paris taken by the authors and whose
Excuse was a mouse. We redraw everything as original flat vector art. Never reuse the old photos.

## The memorable thing
**Enamel street plaques.** Paris street signs (deep blue enamel, white lettering, green rim, four screws,
slight gloss) are the primary buttons and headings of the menu. They hang on a Haussmann façade; hovering
one makes it swing on its top screws. Everything else stays quiet around them.

## Palette
| Token | Hex | Use |
|---|---|---|
| `--enamel` | `#17408B` | plaques, primary actions, black-suit accents |
| `--rim` | `#1F6B4A` | plaque rim, Wallace-fountain green, table mat |
| `--porcelain` | `#F4F8FA` | plaque lettering, card stock, cool white (not cream) |
| `--zinc` | `#A7B6BF` | café counter, panels, neutral surfaces (tints/shades of it) |
| `--awning` | `#D93A2B` | café awning, red suits, danger |
| `--lamp` | `#FFC53D` | street lamps, highlights, legal cards, focus ring |
| `--night` | `#1B2A4A` | text on light, night sky |

The sky of the menu follows the player's clock (dawn, day, dusk, night). Table themes: `jardin`
(green mat, default), `zinc` (café counter), `nuit` (night blue).

## Type (embedded, OFL)
- **Shrikhand** – the word "Tarot" and big moments only ("Garde !", "Chelem !"), like a painted café window.
- **Bricolage Grotesque** (variable: width, weight, optical size) – everything else. Plaques use it
  condensed and bold; numbers use tabular figures.
Body ≥ 15 px, sentence case, no tracked-out capitals.

## Cards
Ratio 5:9 like real tarot cards (viewBox 0 0 200 360), cool-white stock, rounded corners, big index in both corners,
readable when only the left 34 px of the card is visible (fanned hand).
- Pips: classic layouts 1–10. Courts: double-headed flat characters; Paris professions per suit, one palette per suit.
- **Trumps: 21 Paris scenes from dawn (1, Notre-Dame) to night (21, the glittering Eiffel Tower)**; the light of
  the sky progresses with the number, so the colour of the picture alone hints at the card's strength. Big numeral in both corners in a
  band, distinct from suit cards at a glance. Oudlers carry a small gold star.
  1 Notre-Dame at dawn · 2 pedestrian light · 3 fire engine · 4 Seine bridge · 5 sun between the towers · 6 Statue of Liberty of
  Grenelle · 7 Eiffel Tower and aerial métro · 8 street plaque · 9 gilded Pegasus of Pont Alexandre III · 10 Louvre · 11 Institut dome ·
  12 chestnut tree · 13 fruit stall · 14 café terrace · 15 Luxembourg garden statue · 16 toy sailboat on the pond · 17 rounded façade ·
  18 Haussmann corner · 19 colonnade · 20 rooftops at dusk · 21 Eiffel Tower by night
- **Excuse**: the mouse with a dead battery.
- Back: a repeated pattern from Paris cast-iron tree grates.

## Characters
Parisian animals, bust portraits, moods `idle|happy|sad|thinking`: `gaston` pigeon, `colette` cat, `marcel` French bulldog,
`odette` frog, `lucien` fox, `simone` hedgehog, `hector` crow, `fleur` poodle, and `mouse` (**Pixel**, mascot and coach).
Names are proper names, same in every language.

## Difficulty = strength of the coffee
1 Noisette (*Beginner*), 2 Café crème (*Amateur*), 3 Espresso (*Experienced*), 4 Ristretto (*Master*).
The plain-language label is always shown first; the coffee is the picture.

## Motion
Motion explains the game: a card flies from the seat that plays it, the winning card lifts, the trick is swept to the winner,
the dog flips open. The one flourish: at launch, plaques drop and swing into place while cards deal themselves into
a fan. Slam and match victory get confetti. Everything else is a response to the player.
Tone follows the player's side, never the taker's: gold and a smile when it gains, red and a long face when it loses
(trick points, captured Petit, end of a deal).

## Copy
Short, spoken, concrete. A button says what happens. Errors say why and what to do
("You must follow in hearts"), never "Invalid move".
