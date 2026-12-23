# Tarot

*Le tarot à la française (règles FFT) sur votre ordinateur : vous contre la machine, à 3, 4 ou 5 joueurs,
autour d'une table de café parisien. Les atouts sont des vues de Paris, l'Excuse est une souris, et il y a une
école pour ceux qui débutent. Le jeu est en français, anglais, allemand et espagnol.*

Tarot is a desktop version of the French card game *Tarot*, played by the rules of the French federation
(FFT): one human against the computer, with 3, 4 or 5 players. It runs on Windows and Linux, works offline and
is available in French, English, German and Spanish.

![The main menu](docs/images/menu.png)

![A deal with four players, with the coach open](docs/images/table.png)

![Pixel's school, the learning path](docs/images/school.png)

![Setting up a game](docs/images/setup.png)

## What is in it

- 3, 4 (the classic game) or 5 players, with the dog, the called King, handfuls, the Petit au bout and the slam.
- Four computer levels. None of them can see your cards: they are only given what a player at the table knows.
- A school of twelve short lessons, and a coach (Pixel) who can advise you and comment on your moves during a game.
  Games played with the coach are not counted in the statistics.
- The rules inside the game, statistics, a saved game you can resume, three tables, four-colour cards,
  adjustable animation speed.

## The four levels

The level is how strong your opponents are. Each is named after a coffee.

| Level | Coffee | How it plays |
|---|---|---|
| Beginner | Noisette | Follows a few rules of thumb, remembers nothing, sometimes bids on a whim. |
| Amateur | Café crème | Has the right ideas, remembers only the last two tricks, makes some mistakes. |
| Experienced | Espresso | Remembers every card and weighs each move carefully. |
| Master | Ristretto | Imagines the hidden hands many times over and plays each choice out before deciding. |

The measured differences between them are in [docs/04-AI-LEVELS.md](docs/04-AI-LEVELS.md).

## Download

Releases are published on this repository's *Releases* page, when there is one:

- **Windows** (64-bit): `tarot.exe`, a single file, nothing to install. It uses the Microsoft WebView2 runtime,
  which Windows 11 already has. The file is not code-signed, so SmartScreen may warn you the first time
  ("More info", then "Run anyway").
- **Linux** (x86-64): `tarot-linux`. It needs GTK 3 and WebKitGTK 4.1 (on Ubuntu 24.04:
  `sudo apt install libgtk-3-0t64 libwebkit2gtk-4.1-0`), then `chmod +x tarot-linux && ./tarot-linux`.

Settings, statistics and the saved game are JSON files in the `Tarot` folder of your user configuration
directory (`%AppData%\Tarot` on Windows, `~/.config/Tarot` on Linux). Set `TAROT_DATA_DIR` to put them elsewhere.

## Build and run

You need Go 1.25 or 1.26 and the [Wails](https://wails.io) CLI v2.13.0. The CLI does not work with Go 1.27;
with a newer Go installed, prefix the `wails` commands with `GOTOOLCHAIN=go1.26.0`.

```sh
go install github.com/wailsapp/wails/v2/cmd/wails@v2.13.0

wails build -platform windows/amd64                      # build/bin/tarot.exe
wails build -platform linux/amd64 -tags webkit2_41       # build/bin/tarot
wails dev                                                # live reload (Linux: add -tags webkit2_41)
```

On Linux, building needs `libgtk-3-dev`, `libwebkit2gtk-4.1-dev` and `pkg-config`. The Windows executable can
also be built from Linux.

To play in an ordinary browser while developing, without a window or Wails:

```sh
go run -tags devserver . -addr 127.0.0.1:8787
```

Tests (the JavaScript ones need Node 22; the browser tests also need Playwright with Chromium):

```sh
go test ./...
node --test "tests/js/*.test.mjs"
node tests/e2e/run.mjs
go run ./cmd/arena          # the computer levels against each other
```

The code is Go for everything that concerns the game, and plain JavaScript modules for the screen, with no
frontend build step. See [docs/01-ARCHITECTURE.md](docs/01-ARCHITECTURE.md), [docs/02-DESIGN.md](docs/02-DESIGN.md)
and [docs/03-RULES.md](docs/03-RULES.md).

## History

This game replaces a student project written in Java and Swing in 2011. Its trumps were photographs of Paris
taken by the authors, and its Excuse was a mouse, because "ma souris n'avait plus de pile" (my mouse had run out of
battery). The new version is written from scratch and all its drawings are new, but the two ideas stayed: the
trumps are still Paris, from Notre-Dame at dawn (1) to the Eiffel Tower at night (21), and the Excuse is still a
mouse. The old source code is kept in the repository as `Projet Tarot V1 code source.rar`.

## Credits and licence

- Fonts, both under the SIL Open Font License 1.1 (texts in [static/fonts](static/fonts)):
  [Bricolage Grotesque](https://github.com/ateliertriay/bricolage), © 2022 The Bricolage Grotesque Project Authors,
  and Shrikhand, © 2015 Jonny Pinhorn.
- Built with [Wails](https://wails.io).
- The code and the drawings of this project are under the [Apache License 2.0](LICENSE).
