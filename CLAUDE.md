# CLAUDE.md — Tarot

> Single source of truth for anyone (human or agent) working on this project.
> Read it fully, then read the doc in `docs/` that covers what you are touching.

## 1. What this is

**Tarot** is a native desktop version of the French card game *Tarot* (FFT rules) for
3, 4 or 5 players: one human against the computer. Go + [Wails v2](https://wails.io),
vanilla ES modules, no frontend build step. Same stack and conventions as the owner's
`dedup-photos`.

It replaces a 2011 student Java/Swing project (kept as
`Projet Tarot V1 code source.rar`, for inspiration only, never ported). What survives of
it on purpose: **the trumps are Paris**, and **the Excuse is a mouse** ("ma souris n'avait
plus de pile").

Owner: Windows 11, comfortable with JS/Python, not a Go expert → **Go code is commented**
so that each function and non-obvious block explains itself.

## 2. Commands (run from the folder holding `wails.json`)

| Goal | Command |
|---|---|
| Dev, live reload | `wails dev` (Linux: `wails dev -tags webkit2_41`) |
| Windows build | `wails build -platform windows/amd64` |
| Linux build | `wails build -platform linux/amd64 -tags webkit2_41` |
| Play in a normal browser (dev only) | `go run -tags devserver . -addr 127.0.0.1:8787` |
| Go tests | `go test ./...` |
| JS tests (Node 22, no dependency) | `node --test "tests/js/*.test.mjs"` |
| Browser end-to-end tests | `node tests/e2e/run.mjs` |
| Compare AI levels | `go run ./cmd/arena` |

Go 1.25 or 1.26, Wails CLI v2.13.0 (keep equal to `wails/v2` in `go.mod`). The CLI fails with Go 1.27:
prefix it with `GOTOOLCHAIN=go1.26.0`. CI runs every check above on Windows and Linux (`.github/workflows/ci.yml`).

## 3. Layout

```
main.go           Wails entry point (build tag !devserver)
devserver.go      Same App served over HTTP for browsers/tests (build tag devserver)
app*.go           App struct: every method exposed to JS. Thin: no game rules here
internal/tarot/   Rules engine. Pure, deterministic, no I/O, no AI
internal/ai/      The four computer levels. Sees only tarot.Observation (cannot cheat)
internal/game/    A match in progress: turns, events, View, statistics. Joins the other packages
internal/coach/   Hints and move feedback for the learning mode
internal/store/   Settings, statistics, saved game (JSON in the user config dir)
cmd/arena/        AI-vs-AI tournaments used to calibrate the levels
static/           The frontend, embedded in the binary
docs/             01-ARCHITECTURE (contracts), 02-DESIGN, 03-RULES, 04-AI-LEVELS
tests/            js/ (node --test) and e2e/ (Playwright)
```

## 4. Rules that are not negotiable

1. **Go owns the truth.** The frontend never decides if a card is legal, who wins a trick
   or what a deal scores. It renders the `View` and animates the `events`.
2. **No cheating, structurally.** `internal/ai` and `internal/coach` receive a
   `tarot.Observation`, which has no field holding hidden cards. Never pass them a `*Deal`.
3. **No hidden information leaves Go.** The `View` sent to JS never contains opponents'
   cards before the deal is over.
4. **`static/js/api.js` is the only file touching `window.go`.** `state.js` holds shared state.
5. **Every visible string goes through `t('key')`** and exists in fr, en, de and es.
   `node --test "tests/js/*.test.mjs"` fails on a missing or orphan key.
6. **Offline.** No CDN, no remote font, no network call.
7. **Points are integers in half-points** (`Half`), never floats, until display.
8. **No `Math.random`-style global randomness in Go**: pass a `*rand.Rand`, so any deal can
   be replayed from its seed.
9. Files stay small: Go ≤ 300 lines, JS/CSS ≤ 250 lines (SVG art data, translations and tests may exceed it);
   functions ≤ 50 lines. Split by responsibility.
10. Asset paths have no `/static/` prefix (`/css/base.css`).
11. Every animation respects the speed setting and `prefers-reduced-motion`, and none may
    block the game: if an animation fails, the game continues.
