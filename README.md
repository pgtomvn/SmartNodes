# SmartNodes

A browser game that teaches 7–10 year olds to program. Children use their own hands, through a webcam, to drag command blocks and guide a baby dragon to a star. The interface is in Vietnamese and English.

## Run it

You need [Node.js](https://nodejs.org) 22 or newer, a webcam, and Chrome or Edge. There is nothing to install or build.

```bash
npm start            # http://localhost:8000
npm start -- 8080    # another port
```

On the first visit the player ticks a box to agree to the privacy policy (`js/policy.js`, also at `policy.html`); the camera and the hand tracker stay off until then. The game records no information about its players; camera pictures are processed on the device and not saved.

The camera is required: the game waits on a help screen until it can see a hand. An internet connection is needed too, because MediaPipe and the fonts load from CDNs.

## How to play

1. Hold up a hand and point. The cursor follows your index finger. Either hand works, and both at once.
2. Pick a planet and a level on the map. The planets sit on two pages of sky: press the wooden arrow, use the arrow keys, or pinch an empty bit of sky and pull sideways. Planets open in order, once every level of the one before is finished.
3. Pinch a block on the left and let go: it flies into the glowing spot on the rocket train. To put it somewhere else, keep pinching and drag.
4. Drop a block back on the left to remove it. Pinch a snail's shell to change how many times it repeats, or hold the shell with one hand and pull away with the other.
5. Press **Run**, or **Step** to go one move at a time. Bumping into something ends the run. On the first run of a level the dragon asks which tile it will stop on: pinch a tile, or skip.

Every level has three steps: learn, practise, and a challenge. When a level brings a new block, a card opens and the dragon shows what it does; the **!** button opens it again.

Each finished level opens the next page of a story, and three stars earn a sticker. Both are in the book on the map.

Grown-ups can use the keyboard for the tools (not for placing blocks): Space runs, S steps, Z and Y undo and redo, C opens the settings, and `?` shows the rest.

| Planet | Idea |
|---|---|
| Launch Planet | Commands run in order |
| Snail Planet | Loops |
| Mushroom Planet | If… then…: one program has to work on two different paths |
| Two-Season Planet | If… else…: every tile gets one job or the other |
| Bell Planet | Events: say what to do beforehand, do it when the bell rings |
| Ring Planet | Nested loops |
| Crystal Planet | Functions |
| Star Garden Planet | Variables: a bag that remembers a number |
| Mystery Planet | A new random map every time |

The last level of each planet starts with a broken program to fix. Stars are saved in the browser on this computer.

The gear opens the settings: separate volume for music and sounds, the language, and full screen. The home page and the map take turns between two tunes; each planet has its own tune in its levels.

The game goes full screen on the first real click or key press; browsers do not allow it earlier, and a pinch does not count. It stays full screen from page to page. Hold Esc to leave, press F to toggle. `tools/nghe-nhac.html` plays every tune in the game. Add `?debug` to the address to see the tracked hand.

## Code map

| Path | What it does |
|---|---|
| `js/programEngine.js` | Game rules, and the solver that proves levels work |
| `js/missions.js` | All levels, drawn as text maps, and the random level maker |
| `js/program.js`, `js/progress.js` | The program being built; saved stars and right guesses |
| `js/codeApp.js`, `js/blockSystem.js` | The level page, and building programs by hand |
| `js/mapApp.js`, `js/main.js` | The map page and the home page |
| `js/motion.js`, `js/slide.js` | Springs; sliding between the pages of the map |
| `js/story.js`, `js/storybook.js`, `js/shortcuts.js` | The story and stickers; the book that shows them; keyboard shortcuts |
| `js/guides.js`, `js/blockGuide.js` | What each block does, and the card that shows it with a small demo |
| `js/settings.js`, `js/fullscreen.js` | The settings panel; full screen, and how it survives a change of page: the first page stays as a shell and later pages open in a frame over it |
| `css/app.css`, `css/pixel.css` | Layout; then pixel colours, lettering and frames |
| `js/pixel/scene.js`, `homeScene.js`, `mapScene.js`, `codeScene.js` | What the scenes share, with the colours of each planet; the three scenes, drawn on a 2D canvas |
| `js/pixel/px.js`, `sprites.js`, `icons.js` | The pixel drawing board, sprites, icons and the logo |
| `js/pixel/voyage.js` | The flight to the next planet after the last level of a planet (`map.html?fly=1` flies from planet 1 to 2 once planet 2 is open) |
| `js/pixel/globe.js`, `lands.js`, `stopArt.js` | The map: turning planets, what stands on each planet, and the object that marks each level |
| `js/pixel/decorArt.js`, `landmarkArt.js`, `tokens.js` | Drawings in code: decorations, landmarks, and the snow, bells, seeds and bag of the later planets |
| `js/pixel/dragonSheet.js`, `miniStage.js` | The dragon's frames, photographed from the 3D model; the little stage on the block card |
| `js/fx.js`, `js/iris.js` | Stardust over the interface; the circle that closes and opens between pages |
| `js/handWorker.js`, `js/handTracker.js`, `js/pointer.js` | Hand tracking in its own thread, kept alive from page to page; the maths that turns a hand into a steady cursor |
| `js/policy.js`, `js/policyText.js` | The first-visit consent card with its three tabs; the policy text, its version number and the contact address. Notes for the operator are in `docs/CHINH_SACH_VA_AN_TOAN.md` |
| `js/handCursor.js`, `js/gesture.js`, `js/cameraGate.js` | The two cursors, pinch detection, and the screen that requires a camera |
| `js/i18n.js`, `js/sfx.js`, `js/music.js` | Interface text in both languages; sound effects made in code; background music |
| `tools/art/` | Scripts that generate the models and pictures. They also use `js/vinyl.js`, `js/toyKit.js` and `js/toyDragon.js`, which light and build 3D models; the game itself loads no 3D |
| `language.html` | Older English activity, no longer linked from the home page. It has its own styles and 3D background (`js/spaceScene.js`) |

To add a level, add a map and an `answer` to `js/missions.js`. The tests check that the answer wins, fits in the block limit, and (except on the first planet) that a plain list of commands cannot win.

## Test

```bash
npm test             # rules, levels, gestures, springs
npm run test:e2e     # plays the game in a real Chrome with simulated hands
node --test tests/e2e/levels.test.js   # one file; do this if the computer is short of memory
```

The browser tests look for an installed Chrome or Edge; set `CHROME_BIN` if yours is elsewhere. Screenshots go to `.e2e-shots/`.

## Rebuild the art

Only needed if you change something in `tools/art`.

```bash
node tools/art/icons.mjs         # assets/ui, the drawings js/pixel/icons.js replaces with pixel ones
node tools/art/pixel/story.mjs         # story pictures; run after changing the sprites in js/pixel
node tools/art/pixel/lands.mjs         # the landscape of each planet
node tools/art/pixel/dragon-bake.mjs   # the pixel dragon, photographed from assets/models/dragon.glb
node tools/art/pixel/sticker-bake.mjs  # stickers, photographed from the models in assets/models/incoming

pip install numpy scipy scikit-image fast-simplification
python tools/art/models.py      # the first dragon. It overwrites assets/models/dragon.glb, the dragon the game uses now
```

## Privacy

Webcam video is processed in the browser and is never uploaded. The Speaking exercise in `language.html` is different: it uses the browser's speech recognition, and Chrome sends that audio to a server by default.

Asset sources and licences are listed in [assets/CREDITS.md](assets/CREDITS.md). The music in the game is CC0.
