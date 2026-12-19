# CALMDUST COLLECTION — AI CODING ARCADE

Free browser games made together with AI ("vibe coding"): the AI writes the code, people bring the ideas and fine-tune the feel.
No sign-up, no install — open the page and play on PC or phone.

**▶ Play: https://core-calmdust.github.io/aicoding/**

## NEORETRO ARCADES

The feel of '80s arcades, rebuilt with neon and modern game design.

🏆 **IVS NEOCREA — Runner-up Grand Prix / Bandai Namco 021 Fund Award**

| # | Title | Genre |
|---|---|---|
| #4 | [COMET OUTBURST+](https://core-calmdust.github.io/aicoding/arcade/comet-plus/) 🧪 beta | 3D shooter (polygons & wireframes, portrait mode on phones, gamepad) |
| #3 | [COMET OUTBURST](https://core-calmdust.github.io/aicoding/arcade/comet/) | Shooter (gamepad) |
| #2 | [DANMAKU INVADER XTREME+](https://core-calmdust.github.io/aicoding/danmaku-inv.html) | Bullet hell (gamepad) |
| #1 | [CYBER PONG XTREME+](https://core-calmdust.github.io/aicoding/pong.html) | Versus action (phones, gamepad) |

## World Board Game Atlas — 世界のボドゲ大百科

Classic board games and puzzles from around the world, each with a serious AI, step-by-step lessons and large puzzle collections (about 50 titles planned).

- **[Portal](https://core-calmdust.github.io/aicoding/atlas/)** — recently updated games, play on a 3D board in a toy room (Reversi and Shogi so far), shared achievements, coins, shop, gacha and skins, and one account that syncs every game ([atlas/README.md](atlas/README.md)).
- On the top page, games are grouped like the portal: **Chess & Shogi / Line-up & Territory / Race & Sowing / Puzzles**, with search and `#game=<id>` deep links.

### Premium titles

| Title | Category | AI | Lessons | Puzzles | Highlights |
|---|---|---|---|---|---|
| [Shogi](https://core-calmdust.github.io/aicoding/board/shogi/) 🌐 | Chess & Shogi | 19 ranks (to ~2 dan on Shogi Club 24) | 15 steps | 613 tsume | NNUE evaluation learned from Floodgate games, handicap games, rated games vs AI, online play |
| [Chess](https://core-calmdust.github.io/aicoding/board/chess/) 🌐 | Chess & Shogi | 20 levels (≈ Elo 3000 at the top) | 20 steps | 445 | NNUE trained on Lichess evaluated positions, beginner course, 12 opening studies, PGN/FEN ([model card](board/chess/MODEL_CARD.md)) |
| [Checkers](https://core-calmdust.github.io/aicoding/board/checkers/) 🌐 | Chess & Shogi | 20 levels (15 kyu – 5 dan) | 13 steps | 500 | Learned evaluation + endgame database (WebAssembly), 19 openings ([model card](board/checkers/MODEL_CARD.md)) |
| [Reversi V4](https://core-calmdust.github.io/aicoding/board/reversi/) 🌐 | Line-up & Territory | 20 levels | 9 steps | 1,000 | Pattern evaluation from 48M positions, exact solving of the last 20 squares, 85 named openings, rated online play ([model card](board/reversi/MODEL_CARD.md)) |
| [Go](https://core-calmdust.github.io/aicoding/board/go/) 🌐 | Line-up & Territory | 27 levels (18 kyu – 8 dan, top amateur ≈ EGF 2700; measured against KataGo's human-like model) | 21 steps | 500 | KataGo-family neural network + MCTS in WebAssembly, 5×5–19×19, Japanese/Chinese rules, handicap, joseki & fuseki studies ([model card](board/go/MODEL_CARD.md)) |
| [Gomoku & Renju](https://core-calmdust.github.io/aicoding/board/gomoku/) 🌐 | Line-up & Territory | 20 levels (15 kyu – 5 dan) | 12 steps | 500 | Renju / standard / freestyle rules with exact forbidden-move checks, small neural evaluation (WebAssembly), 26 openings ([model card](board/gomoku/MODEL_CARD.md)) |
| [Dots and Boxes](https://core-calmdust.github.io/aicoding/board/dots/) 🌐 | Line-up & Territory | 10 levels | 15 steps | 450 | Perfect play on 3×3 and 4×4, WebAssembly solver for 5×5 endgames, solver-verified openings |
| [Nine Men's Morris](https://core-calmdust.github.io/aicoding/board/morris/) 🌐 | Line-up & Territory | 10 levels | 21 steps | 600 | Nine / Twelve / Six rule sets, learned evaluation, 6 opening studies ([model card](board/morris/MODEL_CARD.md)) |
| [Connect Four](https://core-calmdust.github.io/aicoding/board/connect4/) | Line-up & Territory | 8 levels | 23 steps | 306 | Fully solved — perfect play from move 1 at the top level |
| [Mancala](https://core-calmdust.github.io/aicoding/board/mancala/) | Race & Sowing | 10 levels | 29 steps | 500 | Normal / Easy / Kalah / Sungka, exact endgame solving, physics-based seeds |
| [Backgammon](https://core-calmdust.github.io/aicoding/board/backgammon/) | Race & Sowing | 10 levels | 23 steps | 500 | Neural net from wildbg plus self-play training, exact bear-off database, doubling cube, 3/5/7-point matches |
| [Daily Sudoku](https://core-calmdust.github.io/aicoding/puzzle/sudoku/) | Puzzles | — | — | 1,300 | Three daily puzzles with medals, online rankings, 500-character gacha, 20 themes, 10 variant rule sets, flick input |
| [Speed Sudoku](https://core-calmdust.github.io/aicoding/puzzle/speed-sudoku/) | Puzzles | — | — | 500 stages | 4×4 time attack, 30/60/90-second daily rankings, special rules |
| [SameGame POP!](https://core-calmdust.github.io/aicoding/puzzle/samegame/) | Puzzles | — | — | 400 stages | Pop-art tile clearing, daily puzzle and rankings, BLITZ and Rising modes, missions |
| [Jailbreak Slide](https://core-calmdust.github.io/aicoding/puzzle/jailbreak/) | Puzzles | — | — | 1,000 stages | Sliding-block prison escape: 600-stage course, 3 dailies + Searchlight with rankings, 12 modes (keys, pressure plates, ice, guards, digging, tilting cells…), BFS-verified optimal moves |

🌐 = online play (rating, rooms, lobby, chat)

**Shared by every premium board game** — 10 languages (日本語 / English / 中文 / 한국어 / Español / Français / Português / Deutsch / हिन्दी / العربية), phone support, PC header bar, hands-on rules tutorial (with a game introduction page: history, how to win, culture), lessons and openings shown as cards with mini boards, puzzle collections with stages, stars and medals (play on until the move limit; obvious mistakes are flagged at once), daily puzzle, evaluation graph and move navigation (← → ↑ ↓), undo, hints and coach, post-game review, game sharing by URL, auto-save, solo rated games with placement matches, and a "beep" in the last 5 seconds of byoyomi.

### Previous versions

| Title | Notes |
|---|---|
| [Reversi v3.1](https://core-calmdust.github.io/aicoding/reversi_v3.html) | Previous version of Reversi V4 |
| [Checkers (old)](https://core-calmdust.github.io/aicoding/checker.html) | Previous version of Checkers |

## Folder index

All game folders by category. The folder path is part of each game's public URL (`https://core-calmdust.github.io/aicoding/<folder>/`).

New games go into a category folder — `board/`, `puzzle/`, `card/`, `deduction/`, `arcade/` or `lab/` — and older games move there one at a time with `node tools/move-game.js <old> <category>/<name>`, which rewrites the paths and adds the old address to the redirect table of [`404.html`](404.html) (so old links, saves and shared URLs keep working). Add a new game here when you create its folder.

| Category | Folders |
|---|---|
| Chess & Shogi family | [`board/shogi/`](board/shogi/) Shogi · [`board/chess/`](board/chess/) Chess · [`board/xiangqi/`](board/xiangqi/) Xiangqi · [`board/janggi/`](board/janggi/) Janggi · [`board/checkers/`](board/checkers/) Checkers · [`board/diamond/`](board/diamond/) Diamond Game · [`board/agon/`](board/agon/) Agon · [`board/alquerque/`](board/alquerque/) Alquerque · [`board/fanorona/`](board/fanorona/) Fanorona · [`board/tafl/`](board/tafl/) Hnefatafl · [`board/ugolki/`](board/ugolki/) Ugolki · [`board/loa/`](board/loa/) Lines of Action · [`arcade/overkill/`](arcade/overkill/) Shogi Overkill! |
| Line-up & Territory | [`board/reversi/`](board/reversi/) Reversi · [`board/go/`](board/go/) Go · [`board/gomoku/`](board/gomoku/) Gomoku & Renju · [`board/connect4/`](board/connect4/) Connect Four · [`board/hex/`](board/hex/) Hex · [`board/amazons/`](board/amazons/) Amazons · [`board/breakthrough/`](board/breakthrough/) Breakthrough · [`board/morris/`](board/morris/) Nine Men's Morris · [`board/cube4/`](board/cube4/) 3D Four in a Row |
| Paper & Pencil | [`board/dots/`](board/dots/) Dots and Boxes · [`board/uttt/`](board/uttt/) Ultimate Tic-Tac-Toe |
| Race & Sowing | [`board/backgammon/`](board/backgammon/) Backgammon · [`board/ludo/`](board/ludo/) Ludo & Pachisi · [`board/mancala/`](board/mancala/) Mancala |
| Ancient games | [`board/senet/`](board/senet/) Senet · [`board/ur/`](board/ur/) Royal Game of Ur · [`board/latrunculi/`](board/latrunculi/) Latrunculi · [`board/patolli/`](board/patolli/) Patolli · [`board/chaturaji/`](board/chaturaji/) Chaturaji · [`board/foxgeese/`](board/foxgeese/) Fox and Geese · [`board/konane/`](board/konane/) Konane |
| Flick & Dexterity (3D, played in the portal; the folder holds the engine) | [`board/botao/`](board/botao/) Futebol de Botão · [`board/carrom/`](board/carrom/) Carrom · [`board/crokinole/`](board/crokinole/) Crokinole · [`board/golf/`](board/golf/) Flick Links · [`board/hockey/`](board/hockey/) Table Hockey · [`board/icereversi/`](board/icereversi/) Curling Reversi · [`board/molereversi/`](board/molereversi/) Whack-a-Mole Reversi |
| Cards, Tiles & Dice | [`card/poker/`](card/poker/) Poker · [`card/blackjack/`](card/blackjack/) Blackjack · [`card/baccarat/`](card/baccarat/) Baccarat · [`card/bridge/`](card/bridge/) Contract Bridge · [`card/hearts/`](card/hearts/) Hearts · [`card/guandan/`](card/guandan/) Guandan · [`card/hanafuda/`](card/hanafuda/) Hanafuda · [`card/domino/`](card/domino/) Dominoes · [`card/liarsdice/`](card/liarsdice/) Liar's Dice · [`card/riichi/`](card/riichi/) Riichi Mahjong · [`card/gbmj/`](card/gbmj/) Chinese Official Mahjong · [`card/mahjong/`](card/mahjong/) JANKA (story mahjong) |
| Puzzles | [`puzzle/sudoku/`](puzzle/sudoku/) Daily Sudoku · [`puzzle/speed-sudoku/`](puzzle/speed-sudoku/) Speed Sudoku · [`puzzle/samegame/`](puzzle/samegame/) SameGame POP! · [`puzzle/jailbreak/`](puzzle/jailbreak/) Jailbreak Slider! · [`puzzle/blackhole/`](puzzle/blackhole/) Voidscope · [`puzzle/neonmirror/`](puzzle/neonmirror/) Prismatica · [`puzzle/nobiru/`](puzzle/nobiru/) Nyororon Anagon · [`puzzle/slither/`](puzzle/slither/) Number Loop · [`puzzle/hitofude/`](puzzle/hitofude/) One Stroke Line · [`puzzle/pearl/`](puzzle/pearl/) Pearl Circuit · [`puzzle/potion/`](puzzle/potion/) Potion Mix-Up · [`puzzle/hashi/`](puzzle/hashi/) Island Bridges · [`puzzle/mines/`](puzzle/mines/) Honeycomb Sweeper · [`puzzle/quilt/`](puzzle/quilt/) Starry Patchwork · [`puzzle/gallery/`](puzzle/gallery/) Lamplight Gallery · [`puzzle/hotaru/`](puzzle/hotaru/) Firefly Night · [`puzzle/camp/`](puzzle/camp/) Forest Campsite · [`puzzle/floe/`](puzzle/floe/) Penguin Glide · [`puzzle/zeroone/`](puzzle/zeroone/) Bit Panel · [`puzzle/mathcross/`](puzzle/mathcross/) Math Crossword · [`puzzle/sumcross/`](puzzle/sumcross/) Sum Cross · [`puzzle/solitaire/`](puzzle/solitaire/) Solitaire · [`puzzle/peg/`](puzzle/peg/) Peg Solitaire |
| Deduction & Mystery | [`deduction/hitblow/`](deduction/hitblow/) Hit & Blow · [`deduction/seabattle/`](deduction/seabattle/) Sea Battle · [`deduction/vanished/`](deduction/vanished/) The Vanished Collection · [`deduction/lampblack/`](deduction/lampblack/) Lampblack Werewolf · [`deduction/lampblack-test/`](deduction/lampblack-test/) Lampblack (staging copy) · [`deduction/stormshade/`](deduction/stormshade/) Stormshade |
| Arcade & Action | [`arcade/comet/`](arcade/comet/) COMET OUTBURST · [`arcade/comet-plus/`](arcade/comet-plus/) COMET OUTBURST+ · [`arcade/zenith/`](arcade/zenith/) BLOOMLINE (prototype, 3D anti-grav racer where the ground blooms) · [`pong.html`](pong.html) CYBER PONG XTREME+ · [`danmaku-inv.html`](danmaku-inv.html) DANMAKU INVADER XTREME+ · [`bitbox/`](bitbox/) BITBOX ARCADE · [`arcade/retro/`](arcade/retro/) BITBOX CONSOLE (ROM cartridge shelf + Famicom / Mega Drive ROM player) · [`arcade/wyrm/`](arcade/wyrm/) WYRMSPHERE · [`arcade/dreadnoughts/`](arcade/dreadnoughts/) DREADNOUGHTS · [`arcade/pinball/`](arcade/pinball/) Clockwork Observatory · [`arcade/quiz/`](arcade/quiz/) NEON QUIZ · [`arcade/abyss/`](arcade/abyss/) Paper Abyss · [`arcade/hexdeck/`](arcade/hexdeck/) NUMBERLANDS |
| Other | [`lab/tradelab/`](lab/tradelab/) TRADE LAB (trading-bot simulator) · [`lab/chipstudio/`](lab/chipstudio/) BIT8YTE (NSF piano-roll sequencer) · [`lab/dotedit/`](lab/dotedit/) DOT EDIT (pixel editor for BITBOX art) · [`software/`](software/) Software page assets (MiniMax H3 WebUI) · [`praline/`](praline/) Praline REV assets |
| Previous versions | [`reversi_v3.html`](reversi_v3.html) Reversi v3.1 · [`checker.html`](checker.html) Checkers (old) |
| Old names (redirect pages only) | [`scrawl/`](scrawl/) → arcade/abyss/ · [`wolflantern/`](wolflantern/) → deduction/lampblack/ |

**Site and development**

| Path | What it is |
|---|---|
| [`index.html`](index.html) | top page |
| [`404.html`](404.html) | not-found page; also forwards the old addresses of games moved into category folders |
| [`style.css`](style.css) | top page style |
| [`atlas/`](atlas/) | World Board Game Atlas portal (3D table, achievements, shop, gacha) |
| [`shared/`](shared/) | modules shared by the games (header bar, rules tutorial, puzzle books, saves, online, rating…) |
| [`images/`](images/) | thumbnails, icons, logos |
| [`claude/`](claude/) | specifications (start with handoff-common-rules.md) |
| [`famicom/`](famicom/) · [`megadrive/`](megadrive/) · [`superfamicom/`](superfamicom/) · [`pcengine/`](pcengine/) · [`neogeo/`](neogeo/) | console ROM sources (Famicom / Mega Drive / NEOGEO PETTANTAN!, Super Famicom, PC Engine and NEOGEO GHOST TRAIN in progress); the ROMs play in arcade/retro/ |
| [`tools/`](tools/) | build, check and capture scripts |
| [`workers/`](workers/) | Cloudflare Worker for share links |
| [`.github/`](.github/) | CI |
| [`dev/`](dev/) | test pages |
| [`soundcheck/`](soundcheck/) | phone sound check page |
| [`bench-all.html`](bench-all.html) | engine speed benchmark (all games) |
| [`engine-health.html`](engine-health.html) | engine worker health check |

Each board game folder has its own index.html, engine, i18n, lessons and puzzles, plus MODEL_CARD.md where a learned model is used.

It is a static site with no build step. To run it locally, serve the folder with any static server (the games use Web Workers, WebAssembly and `fetch`, so opening the files directly does not work):

```sh
python3 -m http.server 8000
# → http://localhost:8000/
```

## Credits

- **Shogi** — the evaluation and opening book were learned from games published on the [Floodgate](https://wdoor.c.u-tokyo.ac.jp/shogi/) computer shogi server. The game records themselves are not included in this repository.
- **Reversi** — the evaluation was trained on data published on the [Egaroucid](https://www.egaroucid.nyanyan.dev/) website. The training data is not included.
- **Chess** — the NNUE was trained on positions from the [Lichess evaluation database](https://database.lichess.org/#evals) (CC0). Stockfish was used only locally as a strength yardstick and is not included.
- **Gomoku & Renju** — trained on Gomocup positions; part of them were labelled with evaluations from [Rapfi](https://github.com/dhbloo/rapfi) (GPL-3.0), which was run locally as a teacher only and is not included.
- **Backgammon** — includes a JavaScript port of the [wildbg](https://github.com/carsten-wenderdel/wildbg) neural net (© 2023 Carsten Wenderdel, MIT / Apache-2.0); see [board/backgammon/THIRD_PARTY_LICENSES.txt](board/backgammon/THIRD_PARTY_LICENSES.txt). The lightweight net was trained on our own self-play positions labelled with wildbg evaluations and [wildbg-training](https://github.com/carsten-wenderdel/wildbg-training) rollout data (CC0).
- **Checkers, Nine Men's Morris** — evaluations learned from the engines' own self-play.

## Copyright

Copyright 2026 core-calmdust
