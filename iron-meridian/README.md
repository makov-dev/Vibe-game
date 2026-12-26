# Iron Meridian

Iron Meridian is an original, dependency-free browser strategy prototype. It combines an adventure map, persistent army stacks, resource sites, town recruitment, and tactical battles in a mid-century alternate-history setting.

The three factions, their commanders and units, the setting, and the artwork are original. They draw only on broad WWII-era archetypes—combined arms, massed offensives, and durable elite forces—and do not represent real countries, regimes, or armies. Factions use geometric emblems rather than real-world symbols.

## Play

On a desktop, open `iron-meridian/index.html` or the self-contained `iron-meridian/standalone.html` in a modern browser.

### Android phone — no additional software

1. Open [`standalone.html`](standalone.html) in the game’s GitHub branch.
2. Tap **Download raw file**, or long-press that control and choose **Download link**. Save it to Downloads.
3. Open the phone’s **Files** app, go to **Downloads**, and tap `standalone.html`.
4. Choose the browser already installed on the phone, such as Chrome. If the file opens as text, use **Open with** and select the browser explicitly.

The HTML, CSS, graphics, and game code are all inside this one file. It works offline after download and needs no Termux, local server, account, hosting, or additional app.

### Optional local web server

From the repository root:

```bash
python3 -m http.server 8000 --bind 127.0.0.1
```

Then open `http://127.0.0.1:8000/iron-meridian/`.

## Command modes

### Solo command

Choose your faction and an AI opponent. You control the blue-marked player commander while the AI takes the opposing turn automatically. Battles involving your armies are interactive; AI battles against neutral garrisons resolve automatically.

### Hotseat

Two players share one device and choose separate factions. Players alternate:

- Adventure-map turns, with independent movement, resources, towns, and armies.
- Attacker and defender phases in battles between the two players.
- Pass-device screens between campaign turns and player-versus-player battle phases.

Neutral garrisons remain AI-controlled in hotseat battles.

## Factions

| Faction | Doctrine | Strength |
| --- | --- | --- |
| Concord Union | Field Logistics | +1 adventure-map movement each turn |
| Vanguard Directorate | Relentless Offensive | +15% damage dealt in battle |
| Iron Dominion | Armored Doctrine | Takes 15% less damage in battle |

Each faction has infantry, armor, artillery, and reconnaissance units with distinct names and stat variations.

## Campaign rules

1. Select a highlighted destination on the adventure map.
2. Confirm the move in the Orders panel or select the same destination again.
3. Plains and roads cost 1 movement; forests and hills cost 2. Rivers are impassable except at road bridges.
4. Capture credit depots, steel works, refineries, and towns. Owned sites pay income at the start of your later turns.
5. Move your hero onto a friendly town to recruit. Armies hold at most five stacks.
6. Destroy the opposing field hero or capture their original command town to win.

Casualties persist after battle. Surviving units return to the campaign army or garrison.

## Tactical battles

- Select an active stack.
- Select a blue tile to move. A stack can move once per round.
- Select a red-outlined enemy stack to attack. Artillery can fire at longer range.
- Attacking consumes the stack's action for the round.
- Surviving targets counterattack when the attacker is within their range.
- Use **Hold position** to finish a stack's action without attacking.
- Use **End phase** when finished. Battles have a 20-round limit; surviving strength decides a stalled battle and the losing stacks are overrun.

## Project structure

- `index.html` — start screen, campaign interface, battle screen, and dialogs.
- `styles.css` — responsive command-table presentation, touch controls, and original 2D SVG-style graphics.
- `core.js` — shared campaign, hotseat, AI, movement, economy, and battle rules. It works in browsers and Node.js.
- `app.js` — rendering, input, AI turn orchestration, and pass-device flow.
- `build-standalone.js` — reproducibly inlines the styles and scripts into the offline phone edition.
- `standalone.html` — generated single-file game for downloading and opening directly on a phone.
- `core.test.js` — campaign, economy, hotseat, AI, and tactical-rules tests.
- `app.test.js` — UI startup, HTML references, hotseat handover, faction setup, battle rendering, restart, and standalone-launch tests using a lightweight DOM harness.
- `standalone.test.js` — standalone freshness, offline dependency, script compilation, and phone-layout tests.

## Verify

From the repository root:

```bash
node --check iron-meridian/core.js
node --check iron-meridian/app.js
node --check iron-meridian/build-standalone.js
node iron-meridian/build-standalone.js --check
node --test iron-meridian/*.test.js
```

The prototype currently includes one campaign map and local solo/hotseat play. It does not include network multiplayer, saved campaigns, or additional maps.
