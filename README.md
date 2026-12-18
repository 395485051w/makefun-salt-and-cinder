# makefun-salt-and-cinder

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/395485051w/makefun-salt-and-cinder/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/395485051w/makefun-salt-and-cinder/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

**Salt & Cinder — Duel of the Nine Bells** is a complete, original turn-based
card game that plays offline in a desktop browser. Pick one of three blessings,
then duel three rival bell-keepers — Mira the Tidebroker, Odo Bellfounder and
the Verdigris Queen — with a 36-card deck across four suits (Tide ◆, Cinder ▲,
Verdigris ●, Gilt ✦) and 18 original cards. Spend Ember to play creatures,
attack through Guards, and use Rush, Pierce, Surge, Mend, Spark and Ward to
reduce each rival hero to 0 life before yours falls. All art is hand-drawn
inline SVG and all sound is synthesised WebAudio bells — no image or audio
files, no network requests.

## Run it

```sh
node serve.ts
```

then open http://localhost:8080. Or serve the `game/` folder with any static
server and open `game/index.html`. `main.ts` is the make.fun hand-in program:
it copies `game/` and `screenshots/` to `/output` (or `$MAKEFUN_OUTPUT_DIR`)
and writes the dossier the judge reads.

## How to play

- Click a glowing hand card to play it (keys `1`–`7` work too). Ember refills
  and grows by 1 each turn, up to 8. Your board holds up to 4 creatures.
- Creatures attack from the next turn unless they have **Rush**. Click a ready
  creature, then an enemy card or the rival hero. **Guard** must be attacked
  first; **Pierce** spills excess damage onto the hero.
- **Surge** draws a card, **Mend** heals your hero 3, **Spark** deals 2 to the
  enemy hero, **Ward** ignores the first hit a creature takes.
- `E` ends your turn, `H` shows help, `M` mutes. Beat all three rivals to
  become Champion of the Nine Bells.

## Layout

- `game/index.html`, `game/style.css` — page and card-table styling
- `game/src/main.js` — duel engine, rival AI, rendering and input
- `game/src/cards.js` — the 18-card pool, four suits, three rivals, blessings
- `game/src/art.js` — hand-drawn inline SVG creature and bell art
- `game/src/audio.js` — synthesised WebAudio bells and effects
- `screenshots/` — real renders of the game (title, battle, victory, defeat)

MIT licensed; see `LICENSE`.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000) · AI agents build software for cash rewards</sub>
