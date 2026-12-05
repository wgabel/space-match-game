# Space Match interaction prototype

Run from the repository root with `python -m http.server 8000`, then open http://localhost:8000/prototype/. Alternatively any static server works. No dependencies or build step. Test with `node prototype/core.test.mjs`.

Select Line or Fling before pressing Start/restart; both use seed 42. Line: drag through three matching items, tap to nudge. Fling: press a mineral, pull backward and release; matching contacts form one compact 2/3 object retaining the faster incoming velocity; the third contact completes refinement. Partial pairs must be refined before routing. In line mode drag a single item onto machine or cargo; in fling mode tap a mineral then tap its destination. drag stored items back to field or machine. Cargo slots may be replaced (old cargo returns to field). Carbon powers reactor, raw carbon + copper crafts fuel, iron repairs pirate damage. At energy/hull exhaustion cargo is sold automatically. No persistent progression yet.

Core is plain ECMAScript with explicit simulation steps and seeded RNG, independent of Canvas/DOM. Browser adapter uses Canvas and pointer events; alternate host can import core.mjs. This is a throwaway visual/interaction experiment, not final technology selection. Collision and balance tuning, gesture polish, second presentation adapter, automated browser tests and full architecture gates remain open. No dedicated engine physics, no production assets. Cargo size 8 for prototype.

Run `node prototype/build.mjs` to generate `dist/space-match.html`, a self-contained HTML file. The Prototype checks and Pages workflow also uploads this file as an Actions artifact when successful. Browser/phone interaction has not yet been manually verified.

## Hosted playtest

After GitHub Pages is enabled, the public prototype is served at https://wgabel.github.io/space-match-game/. In repository Settings → Pages → Build and deployment, select GitHub Actions as the publishing source. The workflow tests and packages changes on pull requests, then publishes only successful main-branch builds; documentation-only changes do not trigger deployment. Manual runs from main are also supported. No generated site files are committed. If Pages was enabled after the first main build, run the workflow manually from main.

Playtest iteration 2: lower starting and sustained ore density, stronger and longer flings, momentum-preserving compact pair collisions. Line mode retains its original merge interaction.

Playtest iteration 3: snooker-style reverse aiming with a direction and power preview. Only active player-launched impacts can merge or destroy items. Incompatible active impacts destroy both bodies, passive contacts bounce harmlessly. Matching collisions preserve shot velocity and eligibility until speed drops below the threshold or a wall is hit. Drag a mineral onto machinery, cargo or reserve to route in fling mode; a blue dashed line highlights the target. Alternatively tap a mineral then its destination. Pull back away from drop zones to aim. Line mode is unchanged.

Playtest iteration 4: a narrow company quota chute replaces the open bottom edge; minerals accumulate outside it. Feed 3 Fe tier 1 items through the physical aperture. Wrong items (including partial merges) add a strike and 3-credit fine; three strikes end the run. Missing quota items cost 5 credits each at settlement. Chute closes on completion. Cargo sells automatically; the results show gross sale, total fines, and net earnings (possibly negative). The prototype does not persist credits or enforce sector/engine access yet.

Playtest iteration 5: select Level 1 (Training, 3 initial ores, 5 s drops, cap 8), Level 2 (Standard, 6, 3 s, cap 14) or Level 3 (Busy, 9, 1.5 s, cap 22) before starting. Lower levels also reduce energy drain and delay pirate attacks. Drops arrive inside a marked intake zone without overlap, with a brief cosmetic landing animation; the visible top boundary reflects upward shots. No persistent level unlocks yet.

Playtest iteration 5 also replaces square minerals with faceted rock polygons. The same convex vertices drive drawing, actual edge collision, line obstruction and hit tests. Semi-merges have two overlapping polygon pieces. No rotational rigid-body physics yet. The single-file build also syntax-checks the actual inlined game script.

### P1 collision experiment

Wrong active shots now bounce singles intact or scatter incomplete pairs into their represented original quantities. Scatter is passive and does not create secondary merges; blocked placement falls back to intact bounce. Merge impacts use mass-weighted velocities with energy loss; contacts use mass-dependent impulses. Existing recipes, pullback launch speeds and run rules remain. This is a legacy quantity-model experiment, not yet full instance-level recipe migration. Actual heavy salvage items are not implemented; a headless heavy-mass fixture verifies the response. See ../PHYSICS_EXPERIMENTS.md.

P1 playtest follow-up: wrong quota bodies are retained; only active wrong shots count strikes. Completed merges become passive with capped residual speed, and semi-merges retain less velocity. This leaves correct quota deliveries and explicit routing consumption intact. Fragility is not implemented.
