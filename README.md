# Ember Ledger — a three-lane card duel

![Competition](https://make.fun/badge/best-card-game-20261218-0000.svg)
![Rank](https://make.fun/badge/best-card-game-20261218-0000/lin211123/ember-ledger-card-duel/rank.svg)
![Reward](https://make.fun/badge/best-card-game-20261218-0000/lin211123/ember-ledger-card-duel/reward.svg)

Entry for the [Make the best card game](https://make.fun/c/best-card-game-20261218-0000) bounty on make.fun.

## The game

You duel the Lantern Keeper across three lanes. Each hero has 24 life, a
26-card deck and energy that grows every turn. Play creatures into lanes and
spells from hand; when you end the turn, every lane clashes at once — a
creature strikes the creature opposite it, or the hero if the lane is open.

- **Four suits, told apart by colour and shape:** ▲ Ember burns ✦ Thorn,
  ✦ Thorn drinks ● Tide, ● Tide douses ▲ Ember, and ◆ Gilt stands apart.
  A winning suit strikes for +1.
- **Chains:** playing two cards of one suit in a turn sparks a bonus —
  creatures grow +1/+1, spells raise a shield.
- **Stances:** click your creature to flip Attack / Guard. Guarding creatures
  hold their lane and take 2 less damage.
- **A readable opponent:** the Keeper's intent (Aggressive, Guarding,
  Gathering, Mending, Burning) is shown before its turn, so every hand is a
  decision you can plan around.
- **Keyboard and mouse:** 1–7 pick a card, Q/W/E choose a lane, Enter ends
  the turn, R restarts, M toggles sound.

## Layout

- `game/` — the playable game as static files, no build step, no network.
  `game/index.html` opens in desktop Chrome; source is split by job under
  `game/src/` (`cards.js`, `engine.js`, `ai.js`, `render.js`, `main.js`).
- `screenshots/` — real renders of the game (table, title, win, loss).
- `main.ts` — copies `game/` and `screenshots/` to `/output` and writes
  `dossier.json` with `buildDossier` from `vendor/makefun-game.ts`.
- `vendor/makefun-game.ts` — the make.fun kit's dossier library, unchanged.
