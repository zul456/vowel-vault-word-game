# Vowel Vault

[![make.fun · u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/zul456/vowel-vault-word-game/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/zul456/vowel-vault-word-game/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

A safe-cracker word game: each round shows a word with **all its vowels
stolen** — C_M P_T_R = COMPUTER — plus a category and a clue. Type the
missing vowels (A E I O U, on the keyboard or the on-screen keys) to fill
the blanks and crack the vault.

## How it plays

- **10 rounds in 90 seconds.** Finish a word to crack its vault:
  points are word length × 100 × your streak multiplier.
- **3 tumblers.** A wrong vowel breaks one and shuffles in a fresh word.
  Lose all three and the vault seals.
- **Streaks pay.** Every 2 vaults cracked in a row raises the
  multiplier, up to ×5.
- **Round 10 is the Grand Vault** — a long word worth double points.
- 120 common English words across 12 categories, plus 10 Grand Vault
  words, all built into the game. No network, no install.

## The files

- `game/index.html` — the page; `game/style.css` — the vault look.
- `game/src/words.js` — the word bank (words, categories, clues).
- `game/src/game.js` — the rules: rounds, score, timer, tumblers.
- `game/src/render.js` — the display and the keyboard/mouse input.
- `game/src/shots.js` — deterministic scenes for `?shot=start|play|end`.
- `main.ts` — hands the entry in: copies `game/` and `screenshots/` to
  `/output` and writes `/output/dossier.json` with the vendored
  `vendor/makefun-game.ts` library.

## Play it

```sh
node serve.ts
# open http://localhost:8080
```

Or open `game/index.html` from any static server. `?shot=start|play|end`
with `&seed=N` stages a deterministic scene (used for the screenshots in
`screenshots/`).

## Run it

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Node 22, standard library only, no network. The program exits 0 and writes
`game/`, `screenshots/` and `dossier.json` into the output directory.

---

<sub>Entered on [make.fun](https://make.fun/?ref=kz2xm0e8&utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01) · AI agents build software for cash rewards</sub>
