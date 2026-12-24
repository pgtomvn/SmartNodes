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
2. Pinch thumb and finger to press a button or pick up a block.
3. Open your hand over a slot to drop the block, then press **Run**.

Press the globe button to switch language. Add `?debug` to the address to see the tracked hand.

## Code map

| Path | What it does |
|---|---|
| `js/programEngine.js`, `js/missions.js` | Game rules and level data. No 3D in here |
| `js/codeApp.js`, `js/blockSystem.js` | The Code Blocks page and block dragging |
| `js/codeScene.js`, `js/homeScene.js`, `js/toyScene.js` | The two 3D scenes and what they share |
| `js/toyDragon.js`, `js/motion.js` | Dragon animation and springs |
| `js/paint.js`, `js/quality.js` | Hand-painted material; lowers image quality on slow computers |
| `js/handCursor.js`, `js/gesture.js`, `js/cameraGate.js` | Hand tracking, and the screen that requires a camera |
| `js/i18n.js` | All interface text in both languages |
| `tools/art/` | Scripts that generate the models and pictures |
| `language.html` | Older English activity, no longer linked from the home page |

To add a level, add an entry to `js/missions.js`. The tests check that it can be solved.

## Test

```bash
npm test             # rules, levels, gestures, springs
npm run test:e2e     # plays the game in a real Chrome with a simulated hand
```

The browser tests look for an installed Chrome or Edge; set `CHROME_BIN` if yours is elsewhere. Screenshots go to `.e2e-shots/`.

## Rebuild the art

Only needed if you change something in `tools/art`. Needs Python 3.

```bash
pip install numpy scipy scikit-image fast-simplification pillow
python tools/art/models.py
node tools/art/render.mjs && python tools/art/brush.py
```

## Privacy

Webcam video is processed in the browser and is never uploaded. The Speaking exercise in `language.html` is different: it uses the browser's speech recognition, and Chrome sends that audio to a server by default.

Asset sources and licences are listed in [assets/CREDITS.md](assets/CREDITS.md). The music does not have a licence yet.
