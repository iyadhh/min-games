# Min Games

Tiny one-screen games for the phone, installable as apps (PWA, offline).
Live: https://iyadhh.github.io/min-games/ (install this one page to get every game in one app; each game has a pause/menu button to switch games)

| Game | Path | Code |
|---|---|---|
| Fruit Merge: drop fruits, merge matching ones | `/fruit-merge/` | `src/fruit-merge/` |
| Noodle Rumble: eat, grow, swallow smaller snakes | `/snake/` | `src/snake/` |
| Deep Bite: shark eats smaller fish, from the shallows to the deep | `/shark/` | `src/shark/` |
| Star Hopper: build a staged rocket, fly to the Moon, planets and the Sun | `/rocket/` | `src/rocket/` |
| Pulse Dash: one-tap rhythm runner (jump, flip, fly) | `/dash/` | `src/dash/` |

The root page (`index.html`, `src/hub.ts`) is the menu. Each game has its own page, manifest (`public/<game>/manifest.webmanifest`) and icons, so each can be added to the home screen on its own. One service worker at the root caches everything.

## Fruit Merge bin
Tap the 🗑️ button, then tap any fruit to throw it away. You start each game with 1 bin and hold at most 3. You earn another at 300, 750, 1350, 2100, 3000… points (the bar under the button shows progress). Logic in `src/fruit-merge/bins.ts`.

## Noodle Rumble rules
- Steering is an invisible joystick: touch anywhere and drag the way you want to go (on a PC the snake follows the mouse). A second finger or the ⚡ button boosts (costs a little length).
- Eat glowing dots to grow longer and thicker.
- The arena is endless left and right (it wraps around); only the top and bottom are walls.
- Head to head, the longer snake swallows the shorter one. Running your head into another snake's body or the top/bottom wall ends your game. Dead snakes turn into rich food.

## Deep Bite rules
- Steering is an invisible joystick: touch anywhere and drag; a small push swims slowly, a big push full speed. ⚡ (or a second finger) dashes, then recharges.
- Eat fish at least 10% smaller than you (green outline). Biting a fish your size or bigger (red outline) kills you, and bigger fish hunt you (red arrows at the screen edge).
- Deeper water pays more points (×1.5 open blue, ×2.5 the deep) but has bigger hunters and gets dark.
- Food and power-ups: krill, golden fish (big bonus), 🛡️ shield (survive one bite), 🧲 magnet, 💨 speed kelp, ⭐ frenzy (eat up to 1.5× your size). Jellyfish sting and shrink you.
- Quick bites build a combo up to ×5. Grow through Pup → Reef → Tiger → Great Shark → Megalodon. Each run has 3 missions worth +500 each.

## Star Hopper rules
- Hangar: the rocket stands in the middle; engines and fuel are in the left column, structure and gadgets in the right. Drag a part onto the rocket (the target stage glows) or tap it to add it; drag a part off onto the bin to remove it. Every stage needs an engine and 1–3 tanks; a decoupler adds a stage on top (unlock stages 2–5 in Upgrades). The stats bar shows lift (must be above 1×), Δv, mass and how far this rocket can reach.
- Parts (25): engines Spark, Thunder, Titan, Nova, Plasma, Ion (space only) and Fusion; tanks Small, Medium, Large, Mega, Giga and Side tanks (strapped to a stage); Nose and Aero nose; Decoupler (up to 7 stages), Fins, Boosters, Heavy boosters; gadgets Parachute (+15% coins), Autopilot (perfect staging by itself), Solar panels (coast further), Gold scanner (+25% coins), Heat shield (needed to pass the Sun) and Warp core (a big boost past Saturn when the fuel is gone).
- Route (18 places): clouds → space → orbit → Moon → Venus → Mars → Jupiter → Saturn → Sun → Uranus → Neptune → Pluto → Kuiper belt → Oort cloud → Alpha Centauri → a black hole → Andromeda galaxy → the Edge of the universe. Past the Sun every place needs much more speed (`TUNING.deepSpace` in `src/rocket/flight.ts`); far distances are shown in light-years.
- Flight: one continuous scene — the pad and trees fall away, clouds rush past, the sky darkens, Earth curves into a planet and shrinks behind you; speed lines and stretched stars show how fast you go; a vapour cone when you break the sound barrier.
- Launch: tap STAGE when a stage runs dry. Right on time = "Perfect stage" bonus; early throws fuel away, late carries dead weight. ⏩ speeds the flight up.
- Route: clouds → space → orbit → Moon → Venus → Mars → Jupiter → Saturn → Sun (needs the heat shield).
- Coins: distance, new-record bonus, first visits, perfect staging. Spend them on new parts, better parts (5 levels) and more stages. Progress is saved on the phone (`rk.save`).
- Balance is checked with a simulated player that always buys the cheapest upgrade (see the numbers in the latest commit message).

Shared code (sound, buttons/overlays, finger input, offline) lives in `src/shared/`.

## Develop
- `npm install`, `npm run dev -- --host` (play on the phone over Wi‑Fi)
- `npm test`, `npm run build`
- Push to `main` → GitHub Actions tests, builds and deploys to Pages.

## Pulse Dash rules
- Played sideways (landscape): the game locks to landscape where the phone allows it, otherwise it waits with a "turn your phone sideways" hint. Hold or tap anywhere to jump (holding keeps jumping on every landing). Spikes and block sides crash you; the attempt restarts at once.
- Yellow pads launch you high; yellow rings give an extra jump if you tap while touching them; blue portals flip gravity (yellow flip back); pink portals switch to flying (hold to rise), green back to the cube; orange/blue/green arrows change speed.
- 10 levels unlock in order (Neon Steps, Gravity Garden, Sky Circuit, Bounce Factory, Upside Town, Turbo Lane, Crystal Caves, Storm Flyer, Mirror Maze, Final Pulse), plus Endless (random pieces, getting harder). Practice mode adds 🚩 checkpoints.
- The game is always sideways: if the phone does not rotate the app, the game turns itself 90° (`src/dash/stage.ts`), so you just turn the phone.
- Levels are built from pieces in `src/dash/chunks.ts`; `src/dash/levels.test.ts` runs a bot that must finish every level, so impossible jumps can't ship. `dash/?demo` plays a level by itself with the bot's inputs.
- Music is an original beat made live in the browser (`src/dash/music.ts`).

## Versions
Each game card on the menu shows a small version label (`<span class="ver">v2</span>` in `index.html`). Bump a game's number when you ship a change to it.

## Add a game
1. `<game>/index.html` + `src/<game>/main.ts` (call `registerServiceWorker("../")`).
2. `public/<game>/manifest.webmanifest` and icons in `public/icons/`.
3. Add the page to `build.rollupOptions.input` in `vite.config.ts` and a card to `index.html`.
