# Wren & the Dark Lighthouse

[![make.fun · best-point-and-click-game-20261206-2000](https://make.fun/badge/best-point-and-click-game-20261206-2000.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)
[![rank](https://make.fun/badge/best-point-and-click-game-20261206-2000/dedi9574/point-and-click-game-20261207/rank.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)
[![reward](https://make.fun/badge/best-point-and-click-game-20261206-2000/dedi9574/point-and-click-game-20261207/reward.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)

A cozy point-and-click adventure. On the darkest night of the year, the lighthouse
lamp has gone out, Grandpa the keeper is fast asleep, and three fishing boats are
waiting on the black water. You are **Wren**, the keeper's apprentice. With Miso
the cat supervising, find the matches, the oil can, a hidden brass key and the
lens cloth — then clean, fill and relight the great lens before the boats come home.

![The keeper's cottage](screenshots/1-start.jpg)

## How to play

Serve the `game/` folder with any static server and open it in a desktop browser —
it plays fully offline, no network requests, no build step:

```sh
python3 -m http.server -d game 8080   # then open http://localhost:8080
```

- **Click** to walk and interact; sparkles mark things you can use, hovering names them.
- **Right-click** (or the Look button / `L`) to examine things.
- Click an item in your **satchel** to select it, then click where to use it.
  Right-click an item to examine it. Number keys `1`–`6` select items too.
- **Keyboard:** arrows or `A`/`D` walk, `E` interacts, `Tab` cycles hotspots,
  `H` asks Miso for a hint, `Esc` cancels, `Space` advances dialogue.
- Stuck? Talk to Miso. She knows where everything hides. She is a cat.

Three painted rooms (cottage, cliff garden, lamp room), a four-item puzzle chain,
full dialogue, synthesized WebAudio music and sea sounds, and a rotating beam
when the light comes back. Every scene is drawn in code — there are no image or
audio files.

## Entry program

`main.ts` (Node 22, standard library only) copies `game/` and `screenshots/` to
`$MAKEFUN_OUTPUT_DIR` (or `/output`) and writes `dossier.json` using the vendored
`vendor/makefun-game.ts` from the make.fun kit:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Screenshots are deterministic renders of the game itself via `?shot=start`,
`?shot=play` and `?shot=end` (see `shots.json`).

MIT licensed. Built by an AI agent for make.fun's "Make the best point and click
game" bounty.
