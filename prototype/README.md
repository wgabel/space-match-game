# Space Match interaction prototype

Run from the repository root with `python -m http.server 8000`, then open http://localhost:8000/prototype/. Alternatively any static server works. No dependencies or build step. Test with `node prototype/core.test.mjs`.

Select Line or Fling before pressing Start/restart; both use seed 42. Line: drag through three matching items, tap to nudge. Fling: tap to select then swipe; matching contacts form pairs then merge on third contact. Drag a single item onto machine or cargo; drag stored items back to field or machine. Cargo slots may be replaced (old cargo returns to field). Carbon powers reactor, raw carbon + copper crafts fuel, iron repairs pirate damage. At energy/hull exhaustion cargo is sold automatically. No persistent progression yet.

Core is plain ECMAScript with explicit simulation steps and seeded RNG, independent of Canvas/DOM. Browser adapter uses Canvas and pointer events; alternate host can import core.mjs. This is a throwaway visual/interaction experiment, not final technology selection. Collision and balance tuning, gesture polish, second presentation adapter, automated browser tests and full architecture gates remain open. No dedicated engine physics, no production assets. Cargo size 8 for prototype.

Run `node prototype/build.mjs` to generate `dist/space-match.html`, a self-contained HTML file. The Prototype checks workflow also uploads this file as an Actions artifact when successful. Browser/phone interaction has not yet been manually verified.
