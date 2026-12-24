# SmartNodes

A browser game that teaches 7–10 year olds to program. Children use their own hands, through a webcam, to drag command blocks and guide a baby dragon to a star. The interface is in Vietnamese and English.

## Run it

You need [Node.js](https://nodejs.org) 22 or newer, a webcam, and Chrome or Edge. There is nothing to install or build.

```bash
npm start            # http://localhost:8000
npm start -- 8080    # another port
```

The camera is required: the game waits on a help screen until it can see a hand. An internet connection is needed too, because Three.js, MediaPipe and the fonts load from CDNs.

## How to play

1. Hold up your right hand and point. The cursor follows your index finger.
2. Pick a planet and a level on the map. The first level of every planet is always open.
3. Pinch a block on the left and let go: it flies into the glowing spot on the rocket train. To put it somewhere else, keep pinching and drag.
4. Drop a block back on the left to remove it. Pinch a snail's shell to change how many times it repeats.
5. Press **Run**, or **Step** to go one move at a time.

| Planet | Idea |
|---|---|
| Launch Planet | Commands run in order |
| Snail Planet | Loops |
| Mushroom Planet | Conditions: one program has to work on two different paths |
| Crystal Planet | Functions |
| Mystery Planet | A new random map every time |

The last level of each planet starts with a broken program to fix. Stars are saved in the browser on this computer.

Press the globe to switch language. Open the game with `?style=pixel` for the pixel-art look and `?style=toy` to go back; the browser remembers the choice. Add `?debug` to the address to see the tracked hand.

## Code map

| Path | What it does |
|---|---|
| `js/programEngine.js` | Game rules, and the solver that proves levels work |
| `js/missions.js` | All levels, drawn as text maps, and the random level maker |
| `js/program.js`, `js/progress.js` | The program being built; saved stars |
| `js/codeApp.js`, `js/blockSystem.js` | The level page, and building programs by hand |
| `js/mapApp.js`, `js/main.js` | The map page and the home page |
| `js/codeScene.js`, `js/mapScene.js`, `js/homeScene.js`, `js/toyScene.js` | The three 3D scenes and what they share |
| `js/themes.js` | Colours, light and decorations for each planet |
| `js/toyDragon.js`, `js/motion.js` | Dragon animation and springs |
| `js/toyKit.js`, `js/vinyl.js` | Every toy in the scenes, built from simple shapes; the glossy plastic material |
| `js/style.js`, `js/pixel/`, `css/pixel.css` | The pixel-art look: 2D canvas scenes, sprites and icons drawn in code. Same rules, levels and controls |
| `js/quality.js` | Lowers image quality on slow computers |
| `js/handCursor.js`, `js/gesture.js`, `js/cameraGate.js` | Hand tracking, and the screen that requires a camera |
| `js/i18n.js`, `js/sfx.js` | Interface text in both languages; sound effects made in code |
| `tools/art/` | Scripts that generate the models and pictures |
| `language.html` | Older English activity, no longer linked from the home page |

To add a level, add a map and an `answer` to `js/missions.js`. The tests check that the answer wins, fits in the block limit, and (except on the first planet) that a plain list of commands cannot win.

## Test

```bash
npm test             # rules, levels, gestures, springs
npm run test:e2e     # plays the game in a real Chrome with a simulated hand
STYLE=pixel npm run test:e2e   # the same, in the pixel look
```

The browser tests look for an installed Chrome or Edge; set `CHROME_BIN` if yours is elsewhere. Screenshots go to `.e2e-shots/`.

## Rebuild the art

Only needed if you change something in `tools/art`.

```bash
node tools/art/icons.mjs         # icons

pip install numpy scipy scikit-image fast-simplification
python tools/art/models.py      # dragon
```

For the logo, run `npm start`, open `http://localhost:8000/tools/art/logo.html`, and save the picture as `assets/ui/logo.webp`.

## Privacy

Webcam video is processed in the browser and is never uploaded. The Speaking exercise in `language.html` is different: it uses the browser's speech recognition, and Chrome sends that audio to a server by default.

Asset sources and licences are listed in [assets/CREDITS.md](assets/CREDITS.md). The music does not have a licence yet.
