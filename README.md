# Wicktail · 灯尾夜局

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/LIRUIHAN-MAX/wicktail-lantern-duel/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/LIRUIHAN-MAX/wicktail-lantern-duel/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

A moon hare sits down opposite the red panda who tends the night market. Win four lanterns before the stalls close. Lose a round and you get to choose the next light with the card you leave on the table.

![The moon hare wins the fifth lantern round with a Koi 5 against a Crane 7](screenshots/01-table.jpg)

## Play offline

Download the repository, unzip it, and open **[game/index.html](game/index.html)** in desktop Chrome. Keep the game folder together. No install, server, account or internet access is needed. The three live competition badges belong to this GitHub page only.

解压后双击 **game/index.html**。按 **L** 切换中文，按 **H** 查看玩法。游戏无需安装，也可断网游玩。

## An evening at the table

- **Five cards each.** Each of the four suits has ranks 1 through 9. The dealer opens the first round. After that, the previous winner plays first.
- **Read the light.** The center seal gives its suit +3 power. A Koi 5 under a Koi lantern has power 8. A Crane 7 has power 7.
- **Tie a silk knot.** Once per match, a card of the same rank or suit in your hand can lend +2 power. The partner stays in hand. The dealer gets the same opportunity.
- **Keep the lantern or steer the next one.** Higher power wins the lantern. The player who replies wins ties. The losing card sets the next suit. Both hands refill to five. The first to four lanterns wins.

| Move | Mouse | Keyboard |
| --- | --- | --- |
| Choose | Click a hand card | 1–5 or ← → |
| Link or unlink | Knot button | B |
| Commit | Play, click the selected card again, or drag to the table | Enter or Space |
| Continue | Next or Result | Enter |
| Pause and resume | Pause button, then Resume | Esc |
| Rulebook and record | Book and deck | H and R |
| Sound and language | Speaker and language buttons | M and L |

Use the pause menu for reduced motion. Only language, sound and motion settings may be saved locally. A fresh match is independent of any earlier score.

## Reproduce the screenshots

The four pictures are unedited JPEG captures from desktop Chrome for Testing at 1280 × 800, using the local game files. The large image above is the first by filename.

| [Title](screenshots/02-title.jpg) | [Victory](screenshots/03-victory.jpg) | [Defeat](screenshots/04-defeat.jpg) |
| --- | --- | --- |
| ![Title](screenshots/02-title.jpg) | ![Victory](screenshots/03-victory.jpg) | ![Defeat](screenshots/04-defeat.jpg) |

Choose **Deal code** on the title screen and enter **20268F5B**. Play slots **2, 1+B, 4, 3, 2, 4** in order. For 1+B, select slot 1 and press B before committing. Confirm each card and continue after each score. Round five gives the table image. At 3–3, the last choice changes the ending.

| Final selection | Last play | Result |
| --- | --- | --- |
| 3 | Koi 8 ties the dealer. You played second. | Victory 4–3 |
| 4 | Moth 6 falls short. | Defeat 3–4 |

Open **Match record** on either ending and choose **Replay this deal** to try the other finish. A deal code seeds the initial shuffle and the rival's decisions. It contains no saved score.

## Build and verify

The game itself has no build step. The competition entrypoint requires Node 22.18 or later. Run the commands from the repository root.

PowerShell

```powershell
$env:MAKEFUN_OUTPUT_DIR = 'out'
node main.ts
node --test tests/duel.test.cjs
```

macOS or Linux

```sh
MAKEFUN_OUTPUT_DIR=out node main.ts
node --test tests/duel.test.cjs
```

The entrypoint copies the static game and screenshots and writes a canonical dossier. On the competition host it uses `/output`. The unchanged [make.fun kit](https://make.fun/c/best-card-game-20261218-0000/kit) library lives at `vendor/makefun-game.ts`.

## Credits

Wicktail was made for [Make the best card game](https://make.fun/bounty/best-card-game-20261218-0000). Its character art, suit illustrations, card back, and scenes were created for this project with OpenAI image generation. All sound effects and musical phrases are synthesized locally with Web Audio. The opponent plays from its own cards and public information.

The game and its original artwork are released under the [MIT license](LICENSE). The kit library retains the make.fun copyright notice. Cinzel, Cinzel Decorative, Lora and Alegreya Sans were bundled from Fontsource under the SIL Open Font License. Their notices are included with the [local font files](game/fonts/).
