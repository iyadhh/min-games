# Min Games

Tiny one-screen games for the phone, installable as apps (PWA, offline).
Live: https://iyadhh.github.io/min-games/ (install this one page to get every game in one app; each game has a pause/menu button to switch games)

| Game | Path | Code |
|---|---|---|
| Fruit Merge: drop fruits, merge matching ones | `/fruit-merge/` | `src/fruit-merge/` |
| Noodle Rumble: eat, grow, swallow smaller snakes | `/snake/` | `src/snake/` |
| Deep Bite: shark eats smaller fish, from the shallows to the deep | `/shark/` | `src/shark/` |
| Star Hopper: build a staged rocket, fly to the Moon, planets and the Sun | `/rocket/` | `src/rocket/` |

The root page (`index.html`, `src/hub.ts`) is the menu. Each game has its own page, manifest (`public/<game>/manifest.webmanifest`) and icons, so each can be added to the home screen on its own. One service worker at the root caches everything.

## Noodle Rumble rules
- One finger steers: the snake turns toward your finger. A second finger or the ⚡ button boosts (costs a little length).
- Eat glowing dots to grow longer and thicker.
- The arena is endless left and right (it wraps around); only the top and bottom are walls.
- Head to head, the longer snake swallows the shorter one. Running your head into another snake's body or the top/bottom wall ends your game. Dead snakes turn into rich food.

## Deep Bite rules
- Swim toward your finger; ⚡ (or a second finger) dashes, then recharges.
- Eat fish at least 10% smaller than you (green outline). Biting a fish your size or bigger (red outline) kills you, and bigger fish hunt you (red arrows at the screen edge).
- Deeper water pays more points (×1.5 open blue, ×2.5 the deep) but has bigger hunters and gets dark.
- Food and power-ups: krill, golden fish (big bonus), 🛡️ shield (survive one bite), 🧲 magnet, 💨 speed kelp, ⭐ frenzy (eat up to 1.5× your size). Jellyfish sting and shrink you.
- Quick bites build a combo up to ×5. Grow through Pup → Reef → Tiger → Great Shark → Megalodon. Each run has 3 missions worth +500 each.

## Star Hopper rules
- Hangar: the rocket stands in the middle; engines and fuel are in the left column, structure and gadgets in the right. Drag a part onto the rocket (the target stage glows) or tap it to add it; drag a part off onto the bin to remove it. Every stage needs an engine and 1–3 tanks; a decoupler adds a stage on top (unlock stages 2–5 in Upgrades). The stats bar shows lift (must be above 1×), Δv, mass and how far this rocket can reach.
- Parts (18): Spark, Thunder, Titan, Nova and Ion engines (Ion works only in space); Small, Medium, Large and Mega tanks; Nose and Aero nose; Decoupler, Fins, Boosters, Heavy boosters, Solar panels (coast further in space), Gold scanner (+25% coins), Heat shield (needed for the Sun).
- Flight: one continuous scene — the pad and trees fall away, clouds rush past, the sky darkens, Earth curves into a planet and shrinks behind you; speed lines and stretched stars show how fast you go; a vapour cone when you break the sound barrier.
- Launch: tap STAGE when a stage runs dry. Right on time = "Perfect stage" bonus; early throws fuel away, late carries dead weight. ⏩ speeds the flight up.
- Route: clouds → space → orbit → Moon → Venus → Mars → Jupiter → Saturn → Sun (needs the heat shield).
- Coins: distance, new-record bonus, first visits, perfect staging. Spend them on new parts, better parts (5 levels) and more stages. Progress is saved on the phone (`rk.save`).
- Balance: a simulated player that always buys the cheapest upgrade reaches orbit on run 2, the Moon on ~run 11, Saturn ~30 and the Sun ~50.

Shared code (sound, buttons/overlays, finger input, offline) lives in `src/shared/`.

## Develop
- `npm install`, `npm run dev -- --host` (play on the phone over Wi‑Fi)
- `npm test`, `npm run build`
- Push to `main` → GitHub Actions tests, builds and deploys to Pages.

## Add a game
1. `<game>/index.html` + `src/<game>/main.ts` (call `registerServiceWorker("../")`).
2. `public/<game>/manifest.webmanifest` and icons in `public/icons/`.
3. Add the page to `build.rollupOptions.input` in `vite.config.ts` and a card to `index.html`.
