# SmartNodes — Hand-Tracking Learning Studio

SmartNodes is an interactive, browser-based learning studio that uses hand-tracking to let children explore, play, and learn by interacting directly with on-screen objects. The project combines real-time MediaPipe hand tracking with 3D visuals (Three.js) and playful activity pages ("Language" and "Code Blocks") to boost curiosity, creativity, and computational thinking through embodied interaction.

This README has been rewritten to reflect the project's educational focus, the web-based stack, and how to run and develop the app locally.

---

## Quick summary

- What it is: A web app that turns hand gestures into direct input for learning activities — vocabulary drills, listening/speaking microgames, and block-based coding missions controlled with pinch / grab gestures.
- Who it's for: Educators, makers, and developers building playful learning experiences for children using webcam hand-tracking.
- Key interaction model: Use your right hand (mirrored) to point, pinch to pick up / click, and make a fist for special modes (e.g., "black hole").

### Stack
- Language(s): JavaScript, HTML, CSS
- Framework / runtime: Plain static web app using Three.js for 3D rendering and MediaPipe Hands for hand tracking
- Notable libraries: three (3D), @mediapipe/hands (hand detection), three GLTFLoader, EffectComposer + UnrealBloomPass (visuals)

---

## What you can find in this repo

```
index.html                # Home / portal UI (launch camera, choose Language or Code)
code.html                 # Code Blocks activity (drag/drop blocks with hand gestures)
language.html             # Language Galaxy activity (vocab, listening, speaking)
js/                       # Core JS logic: scenes, hand cursor, app modules
  handCursor.js           # MediaPipe wrapper + virtual cursor / pinch click logic
  main.js                 # Home scene (particles, model, portal transitions)
  codeScene.js            # 3D scene + interactions for code.html
  languageApp.js          # Logic for language.html
  blockSystem.js          # Block palette / sequence system
  missions.js             # Mission definitions for levels
css/                      # Styles for UI and pages
assets/                   # Models, audio, textures, etc.
README.md                 # (this file) project overview and instructions
```

How it fits together: On load `index.html` boots a 3D particle scene (js/main.js) and provides a portal UI to activity pages. The MediaPipe-based hand cursor (js/handCursor.js) maps hand landmarks to a virtual cursor; pinch gestures trigger virtual clicks and grab/drag behavior is implemented by the block system and activity scenes (codeScene.js / languageApp.js).

---

## Run it (fastest)

This is a static web project. The easiest ways to run and test locally:

- Open locally (development, quick test):

  1. Clone the repo:
     ```bash
     git clone https://github.com/pgtomvn/SmartNodes.git
     cd SmartNodes
     ```

  2. Start a simple file server (recommended for modern browser permission behavior):
     ```bash
     # Python 3
     python -m http.server 8000

     # or using Node (http-server)
     npx http-server -p 8000
     ```

  3. Open http://localhost:8000 in Chrome or Edge (Chromium) and allow camera access.

- Direct open (some browsers block getUserMedia on file://):
  - Open `index.html` in a browser, but if hand tracking fails, run a local server as above.

Required permissions: camera access (no audio required). The app uses MediaPipe assets loaded from CDN and will preflight-check the WASM assets.

Recommended browsers: Chromium-based browsers (Chrome, Edge) or up-to-date Firefox. Mobile browsers may work but desktop/laptop webcams give the best experience.

---

## Interaction model & UX notes

- Default control hand: Right (mirrored). The app expects the right hand; the MediaPipe label is mirrored so it appears as Left in the raw classification.
- Cursor mapping: Landmark 8 (index fingertip) controls a virtual cursor. Pinch (index-to-thumb) triggers a click. Fist triggers a special "black hole" mode for strong particle interactions.
- Visual feedback: `#virtual-cursor`, HUD strings (`#track-display`), and CSS classes like `.vhover` / `.clicking` provide interaction feedback.
- Activities:
  - Language (language.html): vocabulary drills, listening, speaking and daily missions.
  - Code Blocks (code.html): drag+drop blocks into a command sequence to control an on-screen character.

Files to inspect for interaction logic:
- `js/handCursor.js` — MediaPipe initialization, cursor smoothing, virtual click/hover
- `js/main.js` — home scene, particle effects and transition to activity pages
- `js/codeScene.js`, `js/blockSystem.js` — block interactions and mission execution
- `js/languageApp.js`, `js/langData.js` — language content and UI wiring

---

## Development

This project currently ships as a static site (no package manager files required). Development workflow:

1. Run a local server (see above).
2. Edit JS/CSS/HTML files in `js/` and `css/` and refresh the browser.
3. If you add npm-based tooling, include a `package.json` and document build steps.

Debugging tips:
- Append `?debug=1` to enable debug visuals (three.js debug class toggles in `js/main.js`).
- The Mediapipe runtime preflights two WASM assets; if the HUD shows `MP ASSET FAIL` check network / CDN availability.
- Use `virtual-cursor` element to observe the mapped cursor coordinates and CSS hover states.

---

## How to contribute

1. Fork the repo and create a branch for your feature: `git checkout -b feat/something`
2. Make your changes and open a PR describing the educational value and UX changes.
3. If you add content (audio, models), ensure assets are under `assets/` and referenced from the pages.

Contributions that improve safety, accessibility (camera privacy prompts, clear disclaimers), child-friendly UX, and localization are especially welcome.

---

## Privacy & safety

- The app uses the user's webcam locally in the browser. No video data is uploaded by default — MediaPipe runs locally.
- If you integrate any server-side telemetry, document it explicitly and provide an opt-in consent flow for children.

---

## Examples & usage

- Launch home and activate the camera: open `index.html`, press "KÍCH HOẠT CAMERA" and grant camera permission.
- Try the Language portal: choose tiles, press PLAY, pinch to select answers.
- Try Code Blocks: pinch to pick up a block, move to the command slot and release to drop; press EXECUTE.

---

## Files & credits

- Hand tracking: `js/handCursor.js` (MediaPipe wrapper)
- Home scene: `index.html` + `js/main.js`
- Activities: `code.html` (with `js/codeScene.js`, `js/blockSystem.js`) and `language.html` (with `js/languageApp.js`)

---

## License

Please add a LICENSE file to declare the project's license (e.g., MIT, Apache-2.0). Until then, assume "All rights reserved" for source contributions.

## Contact

Maintainer: pgtomvn

---

If you'd like, I can:
- Expand the README with step-by-step developer tasks (run/debug, add new activity),
- Add a CONTRIBUTING.md with PR and branching rules,
- Add a minimal package.json and dev server npm scripts,
- Or apply a short in-repo tutorial that walks a child through the Language activity.

Tell me which of these you'd like next and I will update the repository accordingly.
