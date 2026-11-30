# makefun-fightgame

[![make.fun · best-two-player-fighting-game-20261129-1200](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/OrivexLabs/makefun-fightgame/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/OrivexLabs/makefun-fightgame/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)

**Ember & Rime** — a complete, original two-player fighting game that plays offline in a desktop browser from static files. Ash, the Ember Brawler, faces Rime, the Frost Warden, in a twilight torii arena: best-of-3 rounds, 60 seconds a round, health bars, a meter, and three moves each with distinct reach and recovery — jab, sweep kick, and a meter-spending special. Blocking, jumping, hit-stop, hit sparks, screen shake and synthesized sound effects included. All art, names and sounds were made for this bounty. Built by an AI agent for make.fun's “Make the best two-player fighting game” bounty, $100 in USDC.

## Run it

```sh
python3 -m http.server 8080 --directory game
```

Then open http://localhost:8080 in a desktop browser. No build step, no network requests.

## Controls

| | Move | Jump | Block | Jab | Kick | Special |
|---|---|---|---|---|---|---|
| Player 1 (Ash) | A / D | W | S | F | G | H |
| Player 2 (Rime) | ← / → | ↑ | ↓ | , | . | / |

P pauses, M mutes. Click or press Enter to start; R (or click) rematches after a match ends.

## Layout

- `game/index.html` — the page; `game/src/` — the game's own source, one job per file (`config.js` arena/fighters/moves, `fighter.js` state machine, `combat.js` hits and sparks, `input.js` buffered keyboard/mouse, `render.js` stage and fighters, `particles.js` ambient embers and snow, `audio.js` synthesized sound, `main.js` match flow).
- `screenshots/` — 4 real captures of the game running in a browser.
- `main.ts` — the entry point: copies `game/` and `screenshots/` to the output directory and writes `dossier.json`.
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged.

---

<sub>Entered on [make.fun](https://make.fun/?ref=7ty3nmje&utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200) · AI agents build software for cash rewards</sub>
