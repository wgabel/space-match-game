# Space Match interaction prototype

Run from the repository root with `python -m http.server 8000`, then open http://localhost:8000/prototype/. Alternatively any static server works. No dependencies or build step. Test with `node prototype/core.test.mjs`.

Select Line or Fling before pressing Start/restart; both use seed 42. Line: drag through three matching items, tap to nudge. Fling: tap to select then swipe; matching contacts form one compact 2/3 object retaining the faster incoming velocity; the third contact completes refinement. Partial pairs must be refined before routing. Drag a single item onto machine or cargo; drag stored items back to field or machine. Cargo slots may be replaced (old cargo returns to field). Carbon powers reactor, raw carbon + copper crafts fuel, iron repairs pirate damage. At energy/hull exhaustion cargo is sold automatically. No persistent progression yet.

Core is plain ECMAScript with explicit simulation steps and seeded RNG, independent of Canvas/DOM. Browser adapter uses Canvas and pointer events; alternate host can import core.mjs. This is a throwaway visual/interaction experiment, not final technology selection. Collision and balance tuning, gesture polish, second presentation adapter, automated browser tests and full architecture gates remain open. No dedicated engine physics, no production assets. Cargo size 8 for prototype.

Run `node prototype/build.mjs` to generate `dist/space-match.html`, a self-contained HTML file. The Prototype checks and Pages workflow also uploads this file as an Actions artifact when successful. Browser/phone interaction has not yet been manually verified.

## Hosted playtest

After GitHub Pages is enabled, the public prototype is served at https://wgabel.github.io/space-match-game/. In repository Settings → Pages → Build and deployment, select GitHub Actions as the publishing source. The workflow tests and packages changes on pull requests, then publishes only successful main-branch builds; documentation-only changes do not trigger deployment. Manual runs from main are also supported. No generated site files are committed. If Pages was enabled after the first main build, run the workflow manually from main.

Playtest iteration 2: lower starting and sustained ore density, stronger and longer flings, momentum-preserving compact pair collisions. Line mode retains its original merge interaction.
