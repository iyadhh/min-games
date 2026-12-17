# Min Games

Tiny one-screen games for the phone, installable as apps (PWA, offline).
Live: https://iyadhh.github.io/min-games/

| Game | Path | Code |
|---|---|---|
| Fruit Merge: drop fruits, merge matching ones | `/fruit-merge/` | `src/fruit-merge/` |
| Noodle Rumble: eat, grow, swallow smaller snakes | `/snake/` | `src/snake/` |

The root page (`index.html`, `src/hub.ts`) is the menu. Each game has its own page, manifest (`public/<game>/manifest.webmanifest`) and icons, so each can be added to the home screen on its own. One service worker at the root caches everything.

## Noodle Rumble rules
- One finger steers: the snake turns toward your finger. A second finger or the ⚡ button boosts (costs a little length).
- Eat glowing dots to grow longer and thicker.
- Head to head, the longer snake swallows the shorter one. Running your head into another snake's body or a wall ends your game. Dead snakes turn into food.

## Develop
- `npm install`, `npm run dev -- --host` (play on the phone over Wi‑Fi)
- `npm test`, `npm run build`
- Push to `main` → GitHub Actions tests, builds and deploys to Pages.

## Add a game
1. `<game>/index.html` + `src/<game>/main.ts` (call `registerServiceWorker("../")`).
2. `public/<game>/manifest.webmanifest` and icons in `public/icons/`.
3. Add the page to `build.rollupOptions.input` in `vite.config.ts` and a card to `index.html`.
